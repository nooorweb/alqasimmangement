<?php

use App\Http\Controllers\Api\FeeReceiptController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Fee Receipt Management Routes
|--------------------------------------------------------------------------
*/
Route::prefix('receipts')->group(function () {
    Route::get('/', [FeeReceiptController::class, 'index']);
    Route::get('/enrollment/{enrollmentId}', [FeeReceiptController::class, 'byEnrollment'])->whereNumber('enrollmentId');
    Route::get('/{id}', [FeeReceiptController::class, 'show'])->whereNumber('id');
    Route::post('/generate', [FeeReceiptController::class, 'generate']);
    Route::get('/{id}/pdf', [FeeReceiptController::class, 'downloadPdf'])->whereNumber('id');
});
