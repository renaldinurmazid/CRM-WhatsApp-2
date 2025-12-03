<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_users_index_page_is_accessible(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get('/users');

        $response->assertOk();
        $response->assertInertia('users');
    }

    public function test_create_user_page_is_accessible(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get('/users/create');

        $response->assertOk();
        $response->assertInertia('users/create');
    }

    public function test_user_can_be_created(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/users', [
            'name' => 'New User',
            'email' => 'newuser@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'User',
            'status' => 'active',
        ]);

        $response->assertRedirect('/users');
        $this->assertDatabaseHas('users', [
            'name' => 'New User',
            'email' => 'newuser@example.com',
        ]);
    }

    public function test_user_creation_requires_valid_email(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/users', [
            'name' => 'New User',
            'email' => 'invalid-email',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'User',
            'status' => 'active',
        ]);

        $response->assertInvalid('email');
    }

    public function test_user_creation_requires_password_confirmation(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/users', [
            'name' => 'New User',
            'email' => 'newuser@example.com',
            'password' => 'password123',
            'password_confirmation' => 'different',
            'role' => 'User',
            'status' => 'active',
        ]);

        $response->assertInvalid('password');
    }

    public function test_edit_user_page_is_accessible(): void
    {
        $admin = User::factory()->create();
        $user = User::factory()->create();

        $response = $this->actingAs($admin)->get("/users/{$user->id}/edit");

        $response->assertOk();
        $response->assertInertia('users/edit');
    }

    public function test_user_can_be_updated(): void
    {
        $admin = User::factory()->create();
        $user = User::factory()->create([
            'name' => 'Old Name',
            'role' => 'User',
            'status' => 'active',
        ]);

        $response = $this->actingAs($admin)->put("/users/{$user->id}", [
            'name' => 'Updated Name',
            'email' => $user->email,
            'role' => 'Manager',
            'status' => 'active',
        ]);

        $response->assertRedirect('/users');
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Updated Name',
            'role' => 'Manager',
        ]);
    }

    public function test_user_can_be_deleted(): void
    {
        $admin = User::factory()->create();
        $user = User::factory()->create();

        $response = $this->actingAs($admin)->delete("/users/{$user->id}");

        $response->assertRedirect('/users');
        $this->assertDatabaseMissing('users', ['id' => $user->id]);
    }

    public function test_user_cannot_delete_their_own_account(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->delete("/users/{$user->id}");

        $response->assertRedirect();
        $this->assertDatabaseHas('users', ['id' => $user->id]);
    }

    public function test_api_users_endpoint_returns_users(): void
    {
        $user = User::factory()->create();
        User::factory(5)->create();

        $response = $this->actingAs($user)->get('/api/users');

        $response->assertOk();
        $response->assertJsonStructure(['users']);
    }

    public function test_api_users_endpoint_can_filter_by_search(): void
    {
        $user = User::factory()->create();
        User::factory()->create(['name' => 'John Doe', 'email' => 'john@example.com']);
        User::factory()->create(['name' => 'Jane Smith', 'email' => 'jane@example.com']);

        $response = $this->actingAs($user)->get('/api/users?search=John');

        $response->assertOk();
        $users = $response->json('users');
        $this->assertCount(1, $users);
        $this->assertEquals('John Doe', $users[0]['name']);
    }

    public function test_api_stats_endpoint_returns_statistics(): void
    {
        $user = User::factory()->create();
        User::factory(3)->create(['status' => 'active']);
        User::factory(2)->create(['status' => 'inactive']);

        $response = $this->actingAs($user)->get('/api/users/stats');

        $response->assertOk();
        $response->assertJsonStructure(['total', 'active', 'inactive', 'admins']);
    }

    public function test_bulk_update_status(): void
    {
        $admin = User::factory()->create();
        $users = User::factory(3)->create(['status' => 'active']);

        $response = $this->actingAs($admin)->post('/users/bulk-status', [
            'user_ids' => [$users[0]->id, $users[1]->id],
            'status' => 'inactive',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('users', [
            'id' => $users[0]->id,
            'status' => 'inactive',
        ]);
        $this->assertDatabaseHas('users', [
            'id' => $users[1]->id,
            'status' => 'inactive',
        ]);
    }

    public function test_export_users_to_csv(): void
    {
        $user = User::factory()->create();
        User::factory(5)->create();

        $response = $this->actingAs($user)->get('/users/export/csv');

        $response->assertOk();
        $response->assertHeader('Content-Type', 'text/csv');
        $response->assertHeader('Content-Disposition');
    }
}
