<?php

use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('contact.{contactId}', function ($user, $contactId) {
    // Allow authenticated users to listen to contact channels
    // In a production app, you might want to check if the user has permission
    // to view messages for this specific contact
    return $user !== null;
});

Broadcast::channel('messages', function ($user) {
    // Allow all authenticated users to listen to global messages channel
    return $user !== null;
});

Broadcast::channel('fonnte-connection', function ($user) {
    // Allow all authenticated users to listen to Fonnte connection updates
    return $user !== null;
});
