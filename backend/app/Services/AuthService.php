<?php

namespace App\Services;

use App\Models\Admin;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    /**
     * Authenticate an admin user and issue a personal access token.
     *
     * @param string $username
     * @param string $password
     * @return array{user: Admin, token: string}
     * @throws ValidationException
     */
    public function login(string $username, string $password): array
    {
        $admin = Admin::where('username', $username)->first();

        if (! $admin || ! Hash::check($password, $admin->password)) {
            throw ValidationException::withMessages([
                'credentials' => ['Invalid credentials'],
            ]);
        }

        // Generate Sanctum token matching 24h expiration
        $token = $admin->createToken('admin-token', ['*'], now()->addHours(24))->plainTextToken;

        return [
            'user' => $admin,
            'token' => $token,
        ];
    }
}
