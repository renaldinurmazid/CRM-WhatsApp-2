<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FonnteAccount extends Model
{
    protected $table = "fonnte_accounts";
    protected $fillable = [
        'token',
        'phone',
        'is_connected',
    ];

    protected $casts = [
        'is_connected' => 'boolean',
    ];
}
