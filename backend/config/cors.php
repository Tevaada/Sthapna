<?php

return [
    'paths' => ['sanctum/csrf-cookie', 'register', 'login', 'logout', 'api/v1/me', 'api/v1/workspaces', 'api/v1/workspaces/*', 'api/v1/workspace-*'],
    'allowed_methods' => ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    'allowed_origins' => array_values(array_filter(array_map('trim', explode(',', env(
        'STHAPNA_CORS_ORIGINS',
        env('APP_ENV') === 'local' ? 'http://127.0.0.1:3000,http://localhost:3000' : ''
    ))))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['Accept', 'Content-Type', 'X-XSRF-TOKEN', 'If-Match', 'Idempotency-Key'],
    'exposed_headers' => ['Retry-After'],
    'max_age' => 0,
    'supports_credentials' => true,
];
