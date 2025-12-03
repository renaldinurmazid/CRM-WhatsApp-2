<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    protected $fillable = [
        'contact_id',
        'direction',
        'type',
        'body',
        'media_url',
        'media_caption',
        'wa_message_id',
        'status',
        'sender_id',
    ];

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function sender()
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
