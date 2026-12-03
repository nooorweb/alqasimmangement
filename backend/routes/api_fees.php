<?php

use App\Http\Controllers\Api\FeeController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Fee Management Routes
|--------------------------------------------------------------------------
*/
Route::prefix('fees')->group(function () {
    Route::get('/', [FeeController::class, 'index']);
    Route::get('/enrollment/{enrollment_id}', [FeeController::class, 'byEnrollment']);
    Route::get('/student/{enrollmentId}', [FeeController::class, 'studentFees']);
    Route::get('/{id}', [FeeController::class, 'show'])->whereNumber('id');
    Route::post('/', [FeeController::class, 'store']);
    Route::put('/{id}', [FeeController::class, 'update'])->whereNumber('id');
    Route::delete('/{id}', [FeeController::class, 'destroy'])->whereNumber('id');
});
