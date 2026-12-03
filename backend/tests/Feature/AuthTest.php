<?php

namespace Tests\Feature;

use App\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_check_returns_success(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'env',
                'timestamp',
            ])
            ->assertJson([
                'message' => 'Academy Management System API is running',
            ]);
    }

    public function test_login_validation_requires_username_and_password(): void
    {
        $response = $this->postJson('/api/auth/login', []);

        $response->assertStatus(400)
            ->assertJson([
                'message' => 'Username and password are required',
            ]);
    }

    public function test_login_fails_with_invalid_credentials(): void
    {
        Admin::create([
            'username' => 'admin',
            'email' => 'admin@academy.com',
            'password' => Hash::make('secret123'),
            'role' => 'admin',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'username' => 'admin',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(401)
            ->assertJson([
                'message' => 'Invalid credentials',
            ]);
    }

    public function test_login_succeeds_with_valid_credentials(): void
    {
        $admin = Admin::create([
            'username' => 'admin',
            'email' => 'admin@academy.com',
            'password' => Hash::make('secret123'),
            'role' => 'super_admin',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'username' => 'admin',
            'password' => 'secret123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'token',
                'user' => [
                    'id',
                    'username',
                    'role',
                ],
            ])
            ->assertJson([
                'message' => 'Login successful',
                'user' => [
                    'id' => $admin->id,
                    'username' => 'admin',
                    'role' => 'super_admin',
                ],
            ]);
    }

    public function test_signup_is_disabled(): void
    {
        $response = $this->postJson('/api/auth/signup', [
            'username' => 'newadmin',
            'password' => 'password123',
        ]);

        $response->assertStatus(403)
            ->assertJson([
                'message' => 'Registration is disabled',
            ]);
    }

    public function test_verify_fails_when_unauthenticated(): void
    {
        $response = $this->getJson('/api/auth/verify');

        $response->assertStatus(401);
    }

    public function test_verify_succeeds_with_valid_token(): void
    {
        $admin = Admin::create([
            'username' => 'admin',
            'email' => 'admin@academy.com',
            'password' => Hash::make('secret123'),
            'role' => 'admin',
        ]);

        $token = $admin->createToken('test-token')->plainTextToken;

        $response = $this->withHeaders([
            'Authorization' => "Bearer {$token}",
        ])->getJson('/api/auth/verify');

        $response->assertStatus(200)
            ->assertJson([
                'valid' => true,
                'user' => [
                    'id' => $admin->id,
                    'username' => 'admin',
                    'role' => 'admin',
                ],
            ]);
    }

    public function test_logout_revokes_token(): void
    {
        $admin = Admin::create([
            'username' => 'admin',
            'email' => 'admin@academy.com',
            'password' => Hash::make('secret123'),
            'role' => 'admin',
        ]);

        $token = $admin->createToken('test-token')->plainTextToken;

        $response = $this->withHeaders([
            'Authorization' => "Bearer {$token}",
        ])->postJson('/api/auth/logout');

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Logged out successfully',
            ]);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }
}
