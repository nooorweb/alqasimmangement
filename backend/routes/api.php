<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EnrollmentController;
use App\Http\Controllers\Api\ResultController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Api\VerificationController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/

// Health Check
Route::get('/health', function () {
    return response()->json([
        'message' => 'Academy Management System API is running',
        'env' => config('app.env'),
        'timestamp' => now()->toISOString(),
    ]);
});

// Public Student Verification Portal
Route::get('/verify/{enrollmentNumber}', [VerificationController::class, 'verifyStudent']);

// Public Course Catalog
Route::get('/courses', [CourseController::class, 'index']);
Route::get('/courses/{id}', [CourseController::class, 'show'])->whereNumber('id');

// Public Enrollment / Applicant Registration
Route::post('/enrollments', [EnrollmentController::class, 'store']);
Route::post('/students', [StudentController::class, 'store']);

// Authentication Routes
Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/signup', [AuthController::class, 'signup']);
    Route::get('/verify', [AuthController::class, 'verify'])->middleware('auth:sanctum');
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
});

/*
|--------------------------------------------------------------------------
| Protected Admin & Core Routes
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {

    // Authenticated User
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    // Dashboard Statistics & Analytics
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
    Route::get('/dashboard/stats/overview', [DashboardController::class, 'stats']);
    Route::get('/dashboard/recent', [DashboardController::class, 'recent']);

    // Students / Applicants Management
    Route::get('/students/stats/overview', [StudentController::class, 'stats']);
    Route::get('/students', [StudentController::class, 'index']);
    Route::get('/students/{email}/enrollments', [StudentController::class, 'enrollmentsByEmail'])
        ->where('email', '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}');
    Route::get('/students/{cnic}', [StudentController::class, 'showByCnic'])
        ->where('cnic', '[0-9]{5}-[0-9]{7}-[0-9]{1}');
    Route::get('/students/{id}', [StudentController::class, 'show'])->whereNumber('id');
    Route::put('/students/{email}', [StudentController::class, 'updateByEmail'])
        ->where('email', '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}');
    Route::put('/students/{id}', [StudentController::class, 'updateById'])->whereNumber('id');
    Route::delete('/students/{email}', [StudentController::class, 'destroyByEmail'])
        ->where('email', '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}');
    Route::delete('/students/{id}', [StudentController::class, 'destroy'])->whereNumber('id');

    // Courses Admin
    Route::post('/courses', [CourseController::class, 'store']);
    Route::put('/courses/{id}', [CourseController::class, 'update'])->whereNumber('id');
    Route::patch('/courses/{id}/publish', [CourseController::class, 'togglePublish'])->whereNumber('id');
    Route::delete('/courses/{id}', [CourseController::class, 'destroy'])->whereNumber('id');

    // Enrollments Admin
    Route::get('/enrollments/stats/overview', [EnrollmentController::class, 'stats']);
    Route::get('/enrollments/completed', [EnrollmentController::class, 'completed']);
    Route::get('/enrollments', [EnrollmentController::class, 'index']);
    Route::get('/enrollments/{id}', [EnrollmentController::class, 'show'])->whereNumber('id');
    Route::put('/enrollments/{id}/enroll', [EnrollmentController::class, 'enroll'])->whereNumber('id');
    Route::put('/enrollments/{id}/toggle-status', [EnrollmentController::class, 'toggleStatus'])->whereNumber('id');
    Route::put('/enrollments/{id}', [EnrollmentController::class, 'update'])->whereNumber('id');
    Route::delete('/enrollments/{id}', [EnrollmentController::class, 'destroy'])->whereNumber('id');

    // Exam Results Admin
    Route::get('/results', [ResultController::class, 'index']);
    Route::get('/results/{id}', [ResultController::class, 'show'])->whereNumber('id');
    Route::post('/results', [ResultController::class, 'store']);
    Route::put('/results/{id}', [ResultController::class, 'update'])->whereNumber('id');
    Route::delete('/results/{id}', [ResultController::class, 'destroy'])->whereNumber('id');
});

/*
|--------------------------------------------------------------------------
| Modular Extensions (Fees, Certificates & Receipts)
|--------------------------------------------------------------------------
*/
require __DIR__.'/api_fees.php';
require __DIR__.'/api_certificates.php';
require __DIR__.'/api_receipts.php';
