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

class MessageReceived implements ShouldBroadcast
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
     *
     * @return array<int, \Illuminate\Broadcasting\Channel>
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('contact.' . $this->contact->id),
        ];
    }

    /**
     * The event's broadcast name.
     */
    public function broadcastAs(): string
    {
        return 'message.received';
    }

    /**
     * Get the data to broadcast.
     */
    public function broadcastWith(): array
    {
        return [
            'id' => $this->message->id,
            'sender_id' => $this->contact->id,
            'content' => $this->message->body,
            'timestamp' => $this->message->created_at->format('H:i'),
            'read' => false,
            'direction' => $this->message->direction,
            'contact' => [
                'id' => $this->contact->id,
                'name' => $this->contact->name,
                'phone_number' => $this->contact->phone_number,
            ],
        ];
    }
}
