<?php

use App\Http\Controllers\Api\CertificateController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Certificate Management Routes
|--------------------------------------------------------------------------
*/
Route::prefix('certificates')->group(function () {
    // Public download and verification routes
    Route::get('/download/{fileName}', [CertificateController::class, 'download']);
    Route::get('/register/{enrollment_number}', [CertificateController::class, 'verifyCertificate']);
    Route::get('/verify/{certificateNumber}', [CertificateController::class, 'verifyByNumber']);

    // Admin / Management routes
    Route::get('/', [CertificateController::class, 'index']);
    Route::get('/generated', [CertificateController::class, 'generated']);
    Route::post('/generate', [CertificateController::class, 'generate']);
    Route::get('/{id}', [CertificateController::class, 'show'])->whereNumber('id');
    Route::delete('/{id}', [CertificateController::class, 'destroy'])->whereNumber('id');
});
