<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class RequireActiveSession
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless($request->hasSession(), 401, 'Unauthenticated.');

        $guard = Auth::guard('web');
        $user = $guard->user();
        abort_unless($user, 401, 'Unauthenticated.');

        if ($user->disabled_at !== null) {
            $guard->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            abort(401, 'Unauthenticated.');
        }

        return $next($request);
    }
}
