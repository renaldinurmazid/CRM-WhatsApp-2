<?php

namespace App\Http\Controllers;

use App\Models\Contact;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ContactController extends Controller
{
    /**
     * Format phone number to start with 62
     * Converts 08xxx to 628xxx and +62xxx to 62xxx
     */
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
     * Display a listing of the resource.
     */
    public function index()
    {
        $contacts = Contact::paginate(5);

        $contactsData = $contacts->map(function ($contact) {
            return [
                'id' => $contact->id,
                'name' => $contact->name,
                'email' => $contact->email ?? '-',
                'phone_number' => $contact->phone_number,
                'company' => $contact->company ?? '-',
                'notes' => $contact->notes ?? '',
            ];
        });

        return Inertia::render('contacts', [
            'contacts' => $contactsData,
            'pagination' => [
                'current_page' => $contacts->currentPage(),
                'last_page' => $contacts->lastPage(),
                'per_page' => $contacts->perPage(),
                'total' => $contacts->total(),
                'from' => $contacts->firstItem(),
                'to' => $contacts->lastItem(),
            ],
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'phone_number' => 'required|string|max:20',
        ]);

        // Format phone number before saving
        $validated['phone_number'] = $this->formatPhoneNumber($validated['phone_number']);

        $contact = Contact::create($validated);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'contact' => [
                    'id' => $contact->id,
                    'name' => $contact->name,
                    'phone_number' => $contact->phone_number,
                ],
                'message' => 'Kontak berhasil dibuat',
            ]);
        }

        return redirect()->route('contacts.index')
            ->with('success', 'Kontak berhasil dibuat');
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Contact $contact)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'phone_number' => 'required|string|max:20',
        ]);

        // Format phone number before saving
        $validated['phone_number'] = $this->formatPhoneNumber($validated['phone_number']);

        $contact->update($validated);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'contact' => [
                    'id' => $contact->id,
                    'name' => $contact->name,
                    'phone_number' => $contact->phone_number,
                ],
                'message' => 'Kontak berhasil diperbarui',
            ]);
        }

        return redirect()->route('contacts.index')
            ->with('success', 'Kontak berhasil diperbarui');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, Contact $contact)
    {
        $contact->delete();

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Kontak berhasil dihapus',
            ]);
        }

        return redirect()->route('contacts.index')
            ->with('success', 'Kontak berhasil dihapus');
    }
}
