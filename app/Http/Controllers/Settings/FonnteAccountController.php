<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\FonnteAccount;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class FonnteAccountController extends Controller
{
    /**
     * Display the Fonnte account settings page.
     */
    public function index(): Response
    {
        $accounts = FonnteAccount::all();

        return Inertia::render('settings/fonnte-account', [
            'accounts' => $accounts,
        ]);
    }

    /**
     * Store a new Fonnte account.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:20'],
        ]);

        // Check connection status with Fonnte API
        $isConnected = $this->checkConnection($validated['token']);

        FonnteAccount::create([
            'token' => $validated['token'],
            'phone' => $this->formatPhoneNumber($validated['phone']),
            'is_connected' => $isConnected,
        ]);

        return to_route('fonnte-account.index')->with('success', 'Fonnte account added successfully.');
    }

    /**
     * Update an existing Fonnte account.
     */
    public function update(Request $request, FonnteAccount $fonnteAccount): RedirectResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:20'],
        ]);

        // Check connection status with Fonnte API
        $isConnected = $this->checkConnection($validated['token']);

        $fonnteAccount->update([
            'token' => $validated['token'],
            'phone' => $this->formatPhoneNumber($validated['phone']),
            'is_connected' => $isConnected,
        ]);

        return to_route('fonnte-account.index')->with('success', 'Fonnte account updated successfully.');
    }

    /**
     * Delete a Fonnte account.
     */
    public function destroy(FonnteAccount $fonnteAccount): RedirectResponse
    {
        $fonnteAccount->delete();

        return to_route('fonnte-account.index')->with('success', 'Fonnte account deleted successfully.');
    }

    /**
     * Check connection status with Fonnte API.
     */
    private function checkConnection(string $token): bool
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => $token,
            ])->post('https://api.fonnte.com/validate');

            return $response->successful() && $response->json('status') === true;
        } catch (\Exception $e) {
            return false;
        }
    }

    /**
     * Get QR code for WhatsApp connection.
     */
    public function getQrCode(FonnteAccount $fonnteAccount)
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => $fonnteAccount->token,
            ])->post('https://api.fonnte.com/qr', [
                        'type' => 'qr',
                        'whatsapp' => $fonnteAccount->phone,
                    ]);

            if ($response->successful() && $response->json('status') === true) {
                return response()->json([
                    'status' => true,
                    'qr' => $response->json('url'),
                ]);
            }

            return response()->json([
                'status' => false,
                'message' => 'Failed to get QR code',
            ], 400);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    private function formatPhoneNumber(string $phoneNumber): string
    {
        // Remove all spaces, dashes, and parentheses
        $phoneNumber = preg_replace('/[\s\-\(\)]/', '', $phoneNumber);

        // Remove leading +
        if (str_starts_with($phoneNumber, '+')) {
            $phoneNumber = substr($phoneNumber, 1);
        }

        // Convert 08xxx to 628xxx
        if (str_starts_with($phoneNumber, '08')) {
            $phoneNumber = '62' . substr($phoneNumber, 1);
        }

        // If already starts with 62, keep it as is
        // Otherwise, assume it's already in correct format or add 62
        if (!str_starts_with($phoneNumber, '62')) {
            $phoneNumber = '62' . $phoneNumber;
        }

        return $phoneNumber;
    }

    /**
     * Handle webhook from Fonnte for connection status updates.
     */
    public function webhook(Request $request)
    {
        try {
            // Log webhook data for debugging
            Log::info('Fonnte webhook received', $request->all());

            // Get the device/phone number from webhook
            $device = $request->device;

            // Find account by phone number
            $account = FonnteAccount::where('phone', $device)->first();

            if (!$account) {
                Log::warning('Fonnte webhook: Account not found for device', ['device' => $device]);
                return response()->json([
                    'status' => false,
                    'message' => 'Account not found',
                ], 404);
            }

            Log::info('Fonnte webhook: Account found', [
                'account_id' => $account->id,
                'phone' => $account->phone,
                'current_status' => $account->is_connected
            ]);

            $event = $request->status;
            Log::info('Fonnte webhook: Event received', ['event' => $event]);

            if ($event == 'connect') {
                Log::info('Fonnte webhook: Processing CONNECT event');

                $account->is_connected = true;
                $account->save();

                // Refresh to get latest data
                $account->refresh();

                Log::info('Fonnte webhook: Account updated to CONNECTED', [
                    'account_id' => $account->id,
                    'new_status' => $account->is_connected
                ]);

                // Broadcast event to frontend
                broadcast(new \App\Events\FonnteConnectionUpdated($account));

                Log::info('Fonnte webhook: Broadcast sent for CONNECT');

            } elseif ($event == 'disconnect') {
                Log::info('Fonnte webhook: Processing DISCONNECT event');

                $account->is_connected = false;
                $account->save();

                // Refresh to get latest data
                $account->refresh();

                Log::info('Fonnte webhook: Account updated to DISCONNECTED', [
                    'account_id' => $account->id,
                    'new_status' => $account->is_connected
                ]);

                // Broadcast event to frontend
                broadcast(new \App\Events\FonnteConnectionUpdated($account));

                Log::info('Fonnte webhook: Broadcast sent for DISCONNECT');
            }

            return response()->json([
                'status' => true,
                'message' => 'Webhook processed successfully',
            ]);
        } catch (\Exception $e) {
            Log::error('Fonnte webhook error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => false,
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Check current connection status.
     */
    public function checkStatus(FonnteAccount $fonnteAccount)
    {
        $isConnected = $this->checkConnection($fonnteAccount->token);

        $fonnteAccount->update(['is_connected' => $isConnected]);

        return response()->json([
            'status' => true,
            'is_connected' => $isConnected,
        ]);
    }
}
