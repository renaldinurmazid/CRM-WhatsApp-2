<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use App\Models\FonnteAccount;

class FonnteService
{
    /**
     * Send a message using the Fonnte API.
     *
     * @param string $target Phone number in international format without leading '+'.
     * @param string $message The text message to send.
     * @param string|null $countryCode Optional country code (e.g., '62').
     * @return array An array containing 'success' (bool) and 'response' (string) keys.
     */
    public function sendMessage(string $target, string $message, ?string $countryCode = null): array
    {
        try{
            $url = 'https://api.fonnte.com/send';
            $account = FonnteAccount::first();
            $token = $account ? $account->token : env('FONNTE_TOKEN'); // Fallback to env if not found

            $postFields = [
                'target' => $target,
                'message' => $message,
            ];
            if ($countryCode) {
                $postFields['countryCode'] = $countryCode;
            }

            $curl = curl_init();
            curl_setopt_array($curl, [
                CURLOPT_URL => $url,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_ENCODING => '',
                CURLOPT_MAXREDIRS => 10,
                CURLOPT_TIMEOUT => 0,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
                CURLOPT_CUSTOMREQUEST => 'POST',
                CURLOPT_POSTFIELDS => $postFields,
                CURLOPT_HTTPHEADER => [
                    'Authorization: ' . $token,
                ],
            ]);

            $response = curl_exec($curl);
            $error = null;
            if (curl_errno($curl)) {
                $error = curl_error($curl);
                Log::error('Fonnte API request error', ['error' => $error]);
            }
            curl_close($curl);

            if ($error) {
                return ['success' => false, 'response' => $error];
            }

            return ['success' => true, 'response' => $response];
        }catch(\Exception $e){
            Log::error('Fonnte API request error', ['error' => $e->getMessage()]);
            return ['success' => false, 'response' => $e->getMessage()];
        }
    }
}
