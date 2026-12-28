<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CreatorStudioController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - FlipPlay REST API (Modul 5: JWT Auth, RBAC, File Upload)
|--------------------------------------------------------------------------
*/

// 1. Public Routes (Dapat diakses tanpa token JWT)
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->name('auth.register');
    Route::post('/login', [AuthController::class, 'login'])->name('auth.login');
});

Route::apiResource('media', MediaController::class)->only(['index', 'show'])->parameters(['media' => 'media']);

// 2. Protected Routes (Wajib login / memiliki token JWT valid melalui auth:api)
Route::middleware('auth:api')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::get('/me', [AuthController::class, 'me'])->name('auth.me');
        Route::post('/logout', [AuthController::class, 'logout'])->name('auth.logout');
    });

    // Koleksi media milik user (accessible oleh semua user yang terautentikasi)
    Route::get('/users/{user}/collection', [UserController::class, 'getCollection'])->name('users.collection.index');
    Route::post('/users/{user}/collection', [UserController::class, 'addToCollection'])->name('users.collection.store');
    Route::delete('/users/{user}/collection/{media}', [UserController::class, 'removeFromCollection'])->name('users.collection.destroy');

    // 3. Creator Studio & Manajemen Pengguna (Wajib role:creator)
    Route::middleware('role:creator')->group(function () {
        Route::prefix('creator-studio')->name('creator-studio.')->group(function () {
            Route::apiResource('media', CreatorStudioController::class)->parameters(['media' => 'media']);
        });

        Route::apiResource('users', UserController::class);
    });
});
