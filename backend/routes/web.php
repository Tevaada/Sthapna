<?php

use App\Http\Controllers\Auth\SessionController;
use App\Http\Middleware\RequireActiveSession;
use Illuminate\Support\Facades\Route;

Route::post('/register', [SessionController::class, 'register'])->middleware('throttle:registration');
Route::post('/login', [SessionController::class, 'login'])->middleware('throttle:login');
Route::post('/logout', [SessionController::class, 'logout'])->middleware(RequireActiveSession::class);

Route::get('/', function () {
    return view('welcome');
});
