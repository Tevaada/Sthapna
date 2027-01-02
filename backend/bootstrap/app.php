<?php

use App\Http\Middleware\PreventAuthCaching;
use App\Http\Middleware\RequireAccountRole;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        api: __DIR__.'/../routes/api.php',
        health: '/up',
        apiPrefix: 'api/v1',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(PreventAuthCaching::class);
        $middleware->statefulApi();
        $middleware->alias(['role' => RequireAccountRole::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*', 'register', 'login', 'logout', 'sanctum/csrf-cookie')
                || $request->expectsJson(),
        );
        $exceptions->respond(function (Response $response, Throwable $error, Request $request): Response {
            if ($request->is('api/*', 'register', 'login', 'logout', 'sanctum/csrf-cookie')) {
                if ($response->getStatusCode() >= 500) {
                    return response()->json(['message' => 'The request could not be completed.'], $response->getStatusCode())
                        ->header('Cache-Control', 'no-store');
                }
                $response->headers->set('Cache-Control', 'no-store');
            }

            return $response;
        });
    })->create();
