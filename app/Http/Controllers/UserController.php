<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    /**
     * Display a listing of all users.
     */
    public function index()
    {
        $usersQuery = User::paginate(5);

        $users = $usersQuery->items();
        $users = array_map(function ($user) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->getRoleNames()->first() ?? '-',
                'status' => $user->is_active ? 'Active' : 'Inactive',
                'avatar' => 'https://api.dicebear.com/7.x/avataaars/svg?seed=' . urlencode($user->name),
            ];
        }, $users);

        $roles = Role::all(['id', 'name'])->map(function ($role) {
            return [
                'id' => $role->id,
                'name' => $role->name,
            ];
        });

        return Inertia::render('users', [
            'users' => $users,
            'pagination' => [
                'current_page' => $usersQuery->currentPage(),
                'last_page' => $usersQuery->lastPage(),
                'per_page' => $usersQuery->perPage(),
                'total' => $usersQuery->total(),
                'from' => $usersQuery->firstItem(),
                'to' => $usersQuery->lastItem(),
            ],
            'roles' => $roles,
        ]);
    }

    /**
     * Show the form for creating a new user.
     */
    public function create()
    {
    }

    /**
     * Store a newly created user in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'status' => 'nullable|string|in:active,inactive',
            'role' => 'required',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'is_active' => $request->status === 'active',
        ]);

        $user->assignRole($request->role);

        return redirect()->route('users.index');
    }

    /**
     * Display the specified user.
     */
    public function show(User $user)
    {
    }

    /**
     * Show the form for editing the specified user.
     */
    public function edit(User $user)
    {
    }

    /**
     * Update the specified user in storage.
     */
    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'role' => 'required|string',
            'status' => 'nullable|string|in:active,inactive',
        ]);

        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->is_active = ($validated['status'] ?? 'active') === 'active';
        $user->save();

        // Sync role
        if (!empty($validated['role'])) {
            $user->syncRoles($validated['role']);
        }

        return redirect()->route('users.index');
    }

    /**
     * Remove the specified user from storage.
     */
    public function destroy(User $user)
    {
        // Prevent deleting the current authenticated user
        if (Auth::id() === $user->id) {
            return redirect()->back()
                ->with('error', 'Anda tidak dapat menghapus akun Anda sendiri');
        }

        $user->delete();

        return redirect()->route('users.index');
    }
}
