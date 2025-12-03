<?php

namespace App\Http\Controllers;

use App\Events\MessageReceived;
use App\Events\MessageSent;
use App\Events\NewMessageNotification;
use App\Models\Contact;
use App\Models\Message;
use App\Services\TwilioService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use App\Services\FonnteService;

class MessageController extends Controller
{
    /**
     * Display a listing of conversations.
     */
    public function index()
    {
        // Get all contacts with their latest message
        $conversations = Contact::with([
            'messages' => function ($query) {
                $query->latest()->limit(1);
            }
        ])
            ->whereHas('messages')
            ->latest('updated_at')
            ->get()
            ->map(function ($contact) {
                $latestMessage = $contact->messages->first();

                return [
                    'id' => $contact->id,
                    'user' => [
                        'id' => $contact->id,
                        'name' => $contact->name,
                        'avatar' => 'https://api.dicebear.com/7.x/avataaars/svg?seed=' . urlencode($contact->name),
                    ],
                    'lastMessage' => $latestMessage ? $latestMessage->body : '',
                    'timestamp' => $latestMessage ? $latestMessage->created_at->format('H:i') : '',
                    'unread' => $contact->messages()->where('direction', 'incoming')->where('status', '!=', 'read')->count(),
                ];
            });

        // Get all contacts for new conversation modal
        $availableContacts = Contact::select('id', 'name', 'phone_number')
            ->get()
            ->map(function ($contact) {
                return [
                    'id' => $contact->id,
                    'name' => $contact->name,
                    'phone_number' => $contact->phone_number,
                    'avatar' => 'https://api.dicebear.com/7.x/avataaars/svg?seed=' . urlencode($contact->name),
                ];
            });

        // Don't auto-select any conversation on initial render
        return Inertia::render('messages', [
            'conversations' => $conversations->values(),
            'selectedConversation' => null,
            'selectedMessages' => [],
            'availableContacts' => $availableContacts->values(),
        ]);
    }

    /**
     * Get messages for a specific conversation.
     */
    public function getMessages(Contact $contact)
    {
        $messages = $contact->messages()->latest()->get()->reverse()->map(function ($message) {
            return [
                'id' => $message->id,
                'sender_id' => $message->direction === 'outgoing' ? 0 : $message->contact_id,
                'content' => $message->body,
                'timestamp' => $message->created_at->format('H:i'),
                'read' => $message->status !== 'pending',
            ];
        })->values()->all();

        return response()->json([
            'messages' => $messages,
        ]);
    }

    /**
     * Mark messages as read for a specific contact.
     */
    public function markAsRead(Contact $contact)
    {
        try {
            $messagesToUpdate = $contact->messages()
                ->where('direction', 'incoming')
                ->where('status', 'received')
                ->get();

            $updatedCount = 0;

            $messagesToUpdate->each(function ($message) use (&$updatedCount) {
                $message->status = 'read';
                if ($message->save()) {
                    $updatedCount++;
                }
            });

            return response()->json([
                'success' => true,
                'updated_count' => $updatedCount,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to mark messages as read', [
                'contact_id' => $contact->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Send a message.
     */
    public function sendMessage(Request $request, Contact $contact)
    {
        $validated = $request->validate([
            'body' => 'required|string',
        ]);

        try {
            // Save message to database (initial status pending)
            $message = Message::create([
                'contact_id' => $contact->id,
                'direction' => 'outgoing',
                'type' => 'text',
                'body' => $validated['body'],
                'status' => 'pending',
                'sender_id' => Auth::id(),
            ]);

            // Send via Fonnte API
            $fonnte = new FonnteService();
            $result = $fonnte->sendMessage($contact->phone_number, $validated['body']);

            if ($result['success']) {
                // Update status to sent
                $message->status = 'sent';
                $message->save();

                // Broadcast the message sent event
                broadcast(new MessageSent($message, $contact->id));

                if ($request->wantsJson()) {
                    return response()->json([
                        'success' => true,
                        'message' => [
                            'id' => $message->id,
                            'sender_id' => 0,
                            'content' => $message->body,
                            'timestamp' => $message->created_at->format('H:i'),
                            'read' => true,
                        ],
                    ]);
                }

                return back();
            } else {
                // Sending failed, mark as failed
                $message->status = 'failed';
                $message->save();
                Log::error('Fonnte API send failure', ['response' => $result['response']]);
                if ($request->wantsJson()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Failed to send message via Fonnte: ' . $result['response'],
                    ], 500);
                }
                return back()->withErrors(['error' => 'Failed to send message via Fonnte']);
            }
        } catch (\Exception $e) {
            Log::error('WhatsApp send error: ' . $e->getMessage());

            $message = Message::create([
                'contact_id' => $contact->id,
                'direction' => 'outgoing',
                'type' => 'text',
                'body' => $validated['body'],
                'status' => 'failed',
                'sender_id' => Auth::id(),
            ]);

            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Failed to send message: ' . $e->getMessage(),
                ], 500);
            }

            return back()->withErrors(['error' => 'Failed to send message']);
        }
    }
    public function receive(Request $request)
    {
        try {
            Log::info('WhatsApp receive request', ['request' => $request->all()]);
            // Extract relevant fields from webhook payload
            $phone = $request->pengirim ?? $request->device; // Sender's phone number
            $name = $request->name ?? $request->sender ?? 'Unknown';
            $messageBody = $request->pesan ?? $request->message ?? $request->Body ?? '';
            $timestamp = $request->timestamp ?? null;

            // Find or create contact based on sender's phone number
            $contact = Contact::where('phone_number', $phone)->first();
            if (!$contact) {
                $contact = Contact::create([
                    'name' => $name,
                    'phone_number' => $phone,
                ]);
            }

            // Store incoming message
            $message = Message::create([
                'contact_id' => $contact->id,
                'direction' => 'incoming',
                'type' => $request->MessageType ?? 'text',
                'body' => $messageBody,
                'wa_message_id' => $request->SmsMessageSid,
                'status' => 'received',
                // Optionally store timestamp if needed
                // 'received_at' => $timestamp ? \Carbon\Carbon::createFromTimestamp($timestamp) : null,
            ]);

            // Broadcast events
            broadcast(new MessageReceived($message, $contact));
            broadcast(new NewMessageNotification($message, $contact));

            return response('OK', 200);


        } catch (\Exception $e) {
            Log::error('WhatsApp receive error: ' . $e->getMessage());
            return response('Error', 500);
        }
    }

    /**
     * Delete a message.
     */
    public function deleteMessage(Message $message)
    {
        try {
            $message->delete();

            return response()->json([
                'success' => true,
                'message' => 'Message deleted successfully',
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to delete message', [
                'message_id' => $message->id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to delete message',
            ], 500);
        }
    }

}
