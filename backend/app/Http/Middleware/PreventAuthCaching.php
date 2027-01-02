<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PreventAuthCaching
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        if ($request->is('sanctum/csrf-cookie', 'register', 'login', 'logout', 'api/v1/me', 'api/v1/workspaces', 'api/v1/workspaces/*', 'api/v1/workspace-*')) {
            $response->headers->set('Cache-Control', 'no-store');
        }

        return $response;
    }
}
