<?php

use App\Http\Controllers\ContactController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\WhatsAppAccountController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

Route::get('/', function () {
    return Inertia::render('welcome', [
        'canRegister' => Features::enabled(Features::registration()),
    ]);
})->name('home');

Route::post('/webhook/whatsapp', [MessageController::class, 'receive']);
Route::post('/webhook/qr/fonnte', [\App\Http\Controllers\Settings\FonnteAccountController::class, 'webhook']);

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');

    Route::get('messages', [MessageController::class, 'index'])->name('messages.index');
    Route::post('messages/{contact}', [MessageController::class, 'sendMessage'])->name('messages.send');
    Route::get('messages/{contact}/get', [MessageController::class, 'getMessages'])->name('messages.get');
    Route::post('messages/{contact}/mark-read', [MessageController::class, 'markAsRead'])->name('messages.markAsRead');
    Route::delete('messages/{message}', [MessageController::class, 'deleteMessage'])->name('messages.delete');

    // User Management Routes
    Route::resource('users', UserController::class);
    Route::resource('contacts', ContactController::class);
});

require __DIR__ . '/settings.php';
