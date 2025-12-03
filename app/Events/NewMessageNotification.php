<?php

namespace App\Events;

use App\Models\Contact;
use App\Models\Message;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class NewMessageNotification implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $message;
    public $contact;

    /**
     * Create a new event instance.
     */
    public function __construct(Message $message, Contact $contact)
    {
        $this->message = $message;
        $this->contact = $contact;
    }

    /**
     * Get the channels the event should broadcast on.
     */
    public function broadcastOn(): array
    {
        // Broadcast to all authenticated users
        return [
            new PrivateChannel('messages'),
        ];
    }

    /**
     * The event's broadcast name.
     */
    public function broadcastAs(): string
    {
        return 'new.message';
    }

    /**
     * Get the data to broadcast.
     */
    public function broadcastWith(): array
    {
        return [
            'message' => [
                'id' => $this->message->id,
                'content' => $this->message->body,
                'timestamp' => $this->message->created_at->format('H:i'),
                'direction' => $this->message->direction,
            ],
            'conversation' => [
                'id' => $this->contact->id,
                'user' => [
                    'id' => $this->contact->id,
                    'name' => $this->contact->name,
                    'avatar' => "https://api.dicebear.com/7.x/avataaars/svg?seed=" . urlencode($this->contact->name),
                ],
                'lastMessage' => $this->message->body,
                'timestamp' => $this->message->created_at->format('H:i'),
                'unread' => $this->contact->messages()
                    ->where('direction', 'incoming')
                    ->where('status', '!=', 'read')
                    ->count(),
            ],
        ];
    }
}
