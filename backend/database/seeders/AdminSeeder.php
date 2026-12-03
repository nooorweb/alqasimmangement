<?php

namespace Database\Seeders;

use App\Models\Admin;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $admins = [
            [
                'username' => 'admin',
                'email' => 'admin@academy.com',
                'password' => Hash::make('admin123'),
                'role' => 'super_admin',
            ],
            [
                'username' => 'qasim',
                'email' => 'muhammadqasim04950@gmail.com',
                'password' => Hash::make('admin123'),
                'role' => 'admin',
            ],
            [
                'username' => 'noor',
                'email' => 'noor@gmail.com',
                'password' => Hash::make('admin123'),
                'role' => 'admin',
            ],
            [
                'username' => 'amin',
                'email' => 'amin@gmail.com',
                'password' => Hash::make('admin123'),
                'role' => 'admin',
            ],
        ];

        foreach ($admins as $admin) {
            Admin::firstOrCreate(
                ['username' => $admin['username']],
                [
                    'email' => $admin['email'],
                    'password' => $admin['password'],
                    'role' => $admin['role'],
                ]
            );
        }
    }
}
