<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Contact extends Model
{
    protected $fillable = [
        'name',
        'email',
        'phone_number',
        'company',
        'notes',
    ];

    public function messages()
    {
        return $this->hasMany(Message::class);
    }
}
