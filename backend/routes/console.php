<?php
use App\Models\Admin;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

Artisan::command('alqasim:admin {--email=} {--name=} {--username=}', function () {
    $email = $this->option('email') ?: $this->ask('Admin email');
    $name = $this->option('name') ?: $this->ask('Admin full name');
    $username = $this->option('username') ?: Str::before(strtolower((string) $email), '@');
    $password = $this->secret('Password (at least 12 characters)');
    $confirmation = $this->secret('Confirm password');
    $validator = Validator::make(compact('email','name','username','password'), [
        'email' => 'required|email|unique:admins,email',
        'name' => 'required|string|max:255',
        'username' => ['required','string','max:64','regex:/^[a-z0-9_.-]+$/','unique:admins,username'],
        'password' => 'required|string|min:12',
    ]);
    if ($validator->fails() || $password !== $confirmation) {
        $this->error($validator->fails() ? $validator->errors()->first() : 'Passwords do not match.');
        return 1;
    }
    Admin::create(compact('email','name','username','password'));
    $this->info('Al Qasim administrator created.');
    return 0;
})->purpose('Create an administrator locally. No public signup is available.');
