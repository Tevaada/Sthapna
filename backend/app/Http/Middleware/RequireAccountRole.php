<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireAccountRole
{
    public function handle(Request $request, Closure $next, string $role): Response
    {
        $user = $request->user();
        abort_unless($user && $user->disabled_at === null, 401, 'Unauthenticated.');
        abort_unless($user->global_role === $role, 403);

        return $next($request);
    }
}
