<?php

namespace Tests\MySql;

use App\Models\User;
use App\Models\Workspace;
use GuzzleHttp\Client;
use GuzzleHttp\Cookie\CookieJar;
use Illuminate\Cookie\CookieValuePrefix;
use Illuminate\Encryption\Encrypter;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\Process\Process;

trait VerifiesAuthentication
{
    private function assertAuthorizationBoundaries(): void
    {
        $owner = User::factory()->teacher()->create();
        $guestTeacher = User::factory()->teacher()->create();
        $workspace = Workspace::factory()->for($owner, 'owner')->create();

        DB::table('workspace_memberships')->insert([
            ['workspace_id' => $workspace->id, 'user_id' => $owner->id],
            ['workspace_id' => $workspace->id, 'user_id' => $guestTeacher->id],
        ]);

        $this->assertTrue(Gate::forUser($owner)->allows('manage', $workspace));
        $this->assertTrue(Gate::forUser($guestTeacher)->allows('view', $workspace));
        $this->assertFalse(Gate::forUser($guestTeacher)->allows('manage', $workspace));
        $this->assertFalse(Gate::forUser(User::factory()->teacher()->create())->allows('view', $workspace));
        $owner->forceFill(['disabled_at' => now()])->save();
        $this->assertFalse(Gate::forUser($owner)->allows('manage', $workspace));
        $this->assertFalse((new User)->isFillable('global_role'));
    }

    private function assertRealHttpAuthentication(): void
    {
        $listener = stream_socket_server('tcp://127.0.0.1:0');
        $this->assertIsResource($listener);
        $address = stream_socket_get_name($listener, false);
        fclose($listener);

        $origin = 'http://127.0.0.1:3000';
        $encryptionKey = random_bytes(32);
        $storage = dirname(base_path()).'/artifacts/logs/http-test-'.bin2hex(random_bytes(12));
        File::ensureDirectoryExists($storage.'/framework/cache/data');
        $server = new Process([
            PHP_BINARY, '-S', $address,
            base_path('vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php'),
        ], public_path(), [
            'APP_ENV' => 'testing',
            'APP_DEBUG' => 'false',
            'APP_URL' => 'http://'.$address,
            'APP_KEY' => 'base64:'.base64_encode($encryptionKey),
            'DB_CONNECTION' => 'mysql_testing',
            'DB_TEST_PORT' => (string) config('database.connections.mysql_testing.port'),
            'DB_TEST_PASSWORD' => config('database.connections.mysql_testing.password'),
            'SESSION_DRIVER' => 'database',
            'SESSION_ENCRYPT' => 'true',
            'SESSION_COOKIE' => 'sthapna_http_test_session',
            'SESSION_LIFETIME' => '5',
            'CACHE_STORE' => 'file',
            'LARAVEL_STORAGE_PATH' => $storage,
            'EVIDENCE_TEST_ROOT' => $storage.'/app/private',
            'CACHE_PREFIX' => 'auth_http',
            'VIEW_COMPILED_PATH' => $storage.'/framework/views',
            'SANCTUM_STATEFUL_DOMAINS' => '127.0.0.1:3000',
            'STHAPNA_CORS_ORIGINS' => $origin,
        ]);
        $server->setTimeout(15);
        try {
            $server->start();
            $this->assertTrue($server->waitUntil(fn ($type, $buffer) => str_contains($buffer, 'started')));
            $client = new Client([
                'base_uri' => 'http://'.$address, 'http_errors' => false,
                'timeout' => 4, 'headers' => ['Accept' => 'application/json', 'Origin' => $origin],
            ]);
            $jar = new CookieJar;
            $send = function (string $method, string $path, CookieJar $cookies, ?array $payload = null, bool $csrf = true, array $headers = [], array $multipart = []) use ($client) {
                $options = ['cookies' => $cookies];
                if ($payload !== null) {
                    $options['json'] = $payload;
                }
                if ($multipart !== []) {
                    $options['multipart'] = $multipart;
                }
                $token = $cookies->getCookieByName('XSRF-TOKEN');
                if ($csrf && $token) {
                    $headers['X-XSRF-TOKEN'] = rawurldecode($token->getValue());
                }
                $options['headers'] = $headers;

                return $client->request($method, $path, $options);
            };
            $cookieValue = function (CookieJar $cookies, string $name) use ($encryptionKey): string {
                $value = $cookies->getCookieByName($name)?->getValue();
                $this->assertNotEmpty($value);

                return CookieValuePrefix::remove((new Encrypter($encryptionKey, 'aes-256-cbc'))->decrypt(rawurldecode($value), false));
            };
            $sessionId = fn (CookieJar $cookies) => $cookieValue($cookies, 'sthapna_http_test_session');

            $password = bin2hex(random_bytes(16));
            $email = 'phase75-'.bin2hex(random_bytes(5)).'@example.invalid';
            $registration = ['name' => 'Synthetic HTTP Student', 'email' => strtoupper($email),
                'password' => $password, 'password_confirmation' => $password];

            $this->assertSame(401, $send('GET', '/api/v1/me', $jar)->getStatusCode());
            $this->assertSame(401, $client->get('/api/v1/me', ['headers' => ['Authorization' => 'Bearer 1|unissued-token']])->getStatusCode());
            $this->assertSame(419, $send('POST', '/register', $jar, $registration, false)->getStatusCode());
            $this->assertSame(419, $send('POST', '/login', $jar, ['email' => $email, 'password' => $password], false)->getStatusCode());
            $csrf = $send('GET', '/sanctum/csrf-cookie', $jar);
            $this->assertSame(204, $csrf->getStatusCode());
            $this->assertSame($origin, $csrf->getHeaderLine('Access-Control-Allow-Origin'));
            $this->assertSame('true', $csrf->getHeaderLine('Access-Control-Allow-Credentials'));
            $this->assertTrue($jar->getCookieByName('sthapna_http_test_session')->getHttpOnly());
            $this->assertFalse($jar->getCookieByName('XSRF-TOKEN')->getHttpOnly());
            $this->assertStringContainsString('samesite=lax', strtolower(implode(' ', $csrf->getHeader('Set-Cookie'))));
            $this->assertNotSame('http://unrelated.example.invalid', $client->get('/sanctum/csrf-cookie', [
                'headers' => ['Origin' => 'http://unrelated.example.invalid'],
            ])->getHeaderLine('Access-Control-Allow-Origin'));
            $this->assertSame(422, $send('POST', '/register', $jar, ['email' => 'invalid'])->getStatusCode());
            $this->assertSame(422, $send('POST', '/register', $jar, array_replace($registration, ['password_confirmation' => 'different']))->getStatusCode());
            $this->assertSame(422, $send('POST', '/register', $jar, array_replace($registration, ['password' => 'short', 'password_confirmation' => 'short']))->getStatusCode());
            foreach (['role', 'global_role'] as $field) {
                $this->assertSame(422, $send('POST', '/register', $jar, [...$registration, $field => 'teacher'])->getStatusCode());
            }
            $before = $sessionId($jar);
            $response = $send('POST', '/register', $jar, $registration);
            $this->assertSame(201, $response->getStatusCode());
            $user = User::where('email', $email)->sole();
            $profile = ['data' => ['id' => (string) $user->id, 'fullName' => 'Synthetic HTTP Student',
                'email' => $email, 'role' => 'student', 'avatar' => null]];
            $this->assertSame($profile, json_decode((string) $response->getBody(), true, flags: JSON_THROW_ON_ERROR));
            $this->assertTrue(Hash::check($password, $user->password));
            $this->assertNotSame($password, $user->password);
            $this->assertNotSame($before, $sessionId($jar));
            $this->assertDatabaseMissing('sessions', ['id' => $before]);
            $this->assertDatabaseHas('sessions', ['id' => $sessionId($jar), 'user_id' => $user->id]);
            $this->assertWorkspaceHttp($send, $jar, 'base64:'.base64_encode($encryptionKey));
            $this->assertAcademicHttp($send, $jar, $user, $storage, 'base64:'.base64_encode($encryptionKey));
            $this->assertChannelsHttp($send, $jar, $user, 'base64:'.base64_encode($encryptionKey));
            $current = $send('GET', '/api/v1/me', $jar);
            $this->assertSame(200, $current->getStatusCode());
            $this->assertStringContainsString('no-store', $current->getHeaderLine('Cache-Control'));
            $this->assertSame($profile, json_decode((string) $current->getBody(), true, flags: JSON_THROW_ON_ERROR));

            $guest = new CookieJar;
            $send('GET', '/sanctum/csrf-cookie', $guest);
            $this->assertSame(422, $send('POST', '/register', $guest, $registration)->getStatusCode());
            $this->assertSame(1, User::where('email', $email)->count());

            $login = ['email' => $email, 'password' => $password];
            $bad = $send('POST', '/login', $guest, [...$login, 'password' => 'incorrect']);
            $unknown = $send('POST', '/login', $guest, [...$login, 'email' => 'absent@example.invalid']);
            $this->assertSame(401, $bad->getStatusCode());
            $this->assertSame(401, $unknown->getStatusCode());
            $this->assertSame((string) $bad->getBody(), (string) $unknown->getBody());
            $guestId = $sessionId($guest);
            $this->assertSame(200, $send('POST', '/login', $guest, $login)->getStatusCode());
            $authenticatedId = $sessionId($guest);
            $this->assertNotSame($guestId, $authenticatedId);
            $this->assertDatabaseMissing('sessions', ['id' => $guestId]);
            $this->assertSame(419, $send('POST', '/logout', $guest, null, false)->getStatusCode());
            $csrfBeforeLogout = $cookieValue($guest, 'XSRF-TOKEN');
            $stale = new CookieJar(false, $guest->toArray());
            $this->assertSame(204, $send('POST', '/logout', $guest)->getStatusCode());
            $this->assertNotSame($csrfBeforeLogout, $cookieValue($guest, 'XSRF-TOKEN'));
            $this->assertDatabaseMissing('sessions', ['id' => $authenticatedId]);
            $this->assertSame(401, $send('GET', '/api/v1/me', $stale)->getStatusCode());

            DB::table('sessions')->where('id', $sessionId($jar))->update(['last_activity' => now()->subMinutes(6)->timestamp]);
            $this->assertSame(401, $send('GET', '/api/v1/me', $jar)->getStatusCode());
            $this->assertSame(200, $send('POST', '/login', $guest, $login)->getStatusCode());
            $user->forceFill(['disabled_at' => now()])->save();
            $this->assertSame(401, $send('GET', '/api/v1/me', $guest)->getStatusCode());
            $this->assertSame(401, $send('POST', '/login', $guest, $login)->getStatusCode());

            $rateLimited = ['email' => 'throttled-'.bin2hex(random_bytes(5)).'@example.invalid', 'password' => $password];
            for ($attempt = 1; $attempt <= 5; $attempt++) {
                $this->assertSame(401, $send('POST', '/login', $guest, $rateLimited)->getStatusCode());
            }
            $limited = $send('POST', '/login', $guest, $rateLimited);
            $this->assertSame(429, $limited->getStatusCode());
            $this->assertNotEmpty($limited->getHeaderLine('Retry-After'));
        } finally {
            $server->stop();
            File::deleteDirectory($storage);
        }
    }
}
