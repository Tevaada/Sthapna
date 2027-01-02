<?php

namespace App\Http\Controllers\Auth;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\CurrentUserResource;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class SessionController
{
    public function register(RegisterRequest $request): JsonResponse
    {
        abort_if(Auth::guard('web')->check(), 409, 'Sign out before registering another account.');

        $user = new User($request->safe()->only(['name', 'email', 'password']));
        $user->global_role = 'student';
        try {
            $user->save();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'email' => 'Unable to register with this email.',
            ]);
        }

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return CurrentUserResource::make($user)->response()->setStatusCode(201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        abort_if(Auth::guard('web')->check(), 409, 'Sign out before switching accounts.');

        $guard = Auth::guard('web');
        if (! $guard->attempt([...$request->validated(), 'disabled_at' => null])) {
            return response()->json(['message' => 'Invalid email or password.'], 401);
        }

        $request->session()->regenerate();

        return CurrentUserResource::make($guard->user())->response();
    }

    public function logout(Request $request): Response
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }

    public function show(Request $request): CurrentUserResource
    {
        return CurrentUserResource::make($request->user());
    }
}
