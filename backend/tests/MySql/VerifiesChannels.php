<?php

namespace Tests\MySql;

use App\Models\User;
use App\Models\Workspace;
use GuzzleHttp\Cookie\CookieJar;
use Symfony\Component\Process\Process;

trait VerifiesChannels
{
    private function assertChannelsHttp(callable $send, CookieJar $student, User $member, string $appKey): void
    {
        $password = bin2hex(random_bytes(20));
        $teacher = User::factory()->teacher()->create(['password' => $password]);
        $owner = new CookieJar;
        $this->assertSame(204, $send('GET', '/sanctum/csrf-cookie', $owner)->getStatusCode());
        $this->assertSame(200, $send('POST', '/login', $owner, ['email' => $teacher->email, 'password' => $password])->getStatusCode());

        $data = fn ($response) => json_decode((string) $response->getBody(), true, flags: JSON_THROW_ON_ERROR);
        $write = fn ($method, $url, $actor, $key, $payload = null, $version = 1) => $send(
            $method, $url, $actor, $payload, true, ['Idempotency-Key' => $key, 'If-Match' => '"'.$version.'"'],
        );
        $created = $write('POST', '/api/v1/workspaces', $owner, 'channels-new', ['name' => 'New channels workspace']);
        $this->assertSame(201, $created->getStatusCode());
        $this->assertSame(3, Workspace::findOrFail($data($created)['data']['id'])->channels()->count());

        $scope = Workspace::factory()->for($teacher, 'owner')->create(['visibility' => 'public']);
        $foreign = Workspace::factory()->for($teacher, 'owner')->create();
        $scope->memberships()->forceCreate(['user_id' => $teacher->id]);
        $foreign->memberships()->forceCreate(['user_id' => $teacher->id]);
        $base = '/api/v1/workspaces/'.$scope->id.'/channels';
        $general = $base.'/general/posts';
        $announcements = $base.'/announcements/posts';
        $this->assertSame(404, $send('GET', $base, $student)->getStatusCode());
        $this->assertSame(0, $scope->channels()->count());
        $scope->memberships()->forceCreate(['user_id' => $member->id, 'designation' => 'administrator']);
        foreach ([$student, $owner] as $actor) {
            $response = $send('GET', $base, $actor);
            $this->assertSame(200, $response->getStatusCode());
            $this->assertSame(['announcements', 'general', 'questions-and-help'], array_column($data($response)['data'], 'id'));
        }
        $this->assertSame(3, $scope->channels()->count());
        $this->assertFalse($data($send('GET', $base.'/announcements', $student))['data']['canPublish']);
        $this->assertSame(403, $write('POST', $announcements, $student, 'denied', ['title' => 'Denied', 'body' => 'Text'])->getStatusCode());
        $this->assertSame(422, $write('POST', $announcements, $owner, 'long-title', ['title' => str_repeat('a', 101), 'body' => 'Text'])->getStatusCode());
        $this->assertSame(422, $write('POST', $general, $student, 'long-message', ['body' => str_repeat('a', 2001)])->getStatusCode());
        $this->assertSame(422, $write('POST', $general, $student, 'empty', ['body' => '   '])->getStatusCode());

        $notice = $write('POST', $announcements, $owner, 'notice', ['title' => 'Release bulletin', 'body' => 'Read this']);
        $this->assertSame(201, $notice->getStatusCode());
        $notice = $data($notice)['data'];
        $noticeUrl = $announcements.'/'.$notice['id'];
        $this->assertSame(403, $write('PATCH', $noticeUrl, $student, 'denied-pin', ['pinned' => true])->getStatusCode());
        $pinned = $write('PATCH', $noticeUrl, $owner, 'pin', ['pinned' => true]);
        $this->assertSame(200, $pinned->getStatusCode());
        $this->assertTrue($data($pinned)['data']['pinned']);
        $later = $write('POST', $announcements, $owner, 'later-notice', ['title' => 'Later bulletin', 'body' => 'Newer notice']);
        $this->assertSame(201, $later->getStatusCode());
        $this->assertSame(
            [$notice['id'], $data($later)['data']['id']],
            array_column($data($send('GET', $announcements, $student))['data'], 'id'),
        );
        $this->assertSame(412, $write('PATCH', $noticeUrl, $owner, 'stale', ['title' => 'Stale'])->getStatusCode());
        $edited = $write('PATCH', $noticeUrl, $owner, 'edit-notice', ['title' => 'Updated bulletin', 'pinned' => false], 2);
        $this->assertSame(200, $edited->getStatusCode());
        $this->assertFalse($data($edited)['data']['pinned']);
        $this->assertSame([$notice['id']], array_column($data($send('GET', $announcements.'?q=Updated', $student))['data'], 'id'));
        $this->assertSame(204, $write('DELETE', $noticeUrl, $owner, 'delete-notice', version: 3)->getStatusCode());
        $this->assertSame(404, $send('GET', $noticeUrl, $student)->getStatusCode());

        $message = $write('POST', $general, $student, 'message', ['body' => 'Original discussion']);
        $this->assertSame(201, $message->getStatusCode());
        $original = $data($message)['data']['id'];
        $url = $general.'/'.$original;
        $this->assertSame($original, $data($write('POST', $general, $student, 'message', ['body' => 'Original discussion']))['data']['id']);
        $this->assertSame(409, $write('POST', $general, $student, 'message', ['body' => 'Changed retry'])->getStatusCode());
        $this->assertSame(403, $write('PATCH', $url, $owner, 'edit-other', ['body' => 'Changed'])->getStatusCode());
        $this->assertSame(403, $write('DELETE', $url, $owner, 'delete-other')->getStatusCode());
        $this->assertSame(428, $send('PATCH', $url, $student, ['body' => 'No version'], true, ['Idempotency-Key' => 'no-version'])->getStatusCode());
        $this->assertSame(404, $write('POST', $base.'/questions-and-help/posts', $owner, 'cross-channel', ['body' => 'Wrong channel', 'replyTo' => $original])->getStatusCode());

        $foreignUrl = '/api/v1/workspaces/'.$foreign->id.'/channels/general/posts';
        $this->assertSame(404, $write('POST', $foreignUrl, $owner, 'foreign-reply', ['body' => 'Wrong workspace', 'replyTo' => $original])->getStatusCode());
        $this->assertSame(0, $foreign->channels()->count(), 'Failed write rolled back lazy initialization.');
        $this->assertSame(201, $write('POST', $foreignUrl, $owner, 'foreign-reply', ['body' => 'Receipt can be reused'])->getStatusCode());
        $reply = $write('POST', $general, $owner, 'reply', ['body' => 'Reply', 'replyTo' => $original]);
        $this->assertSame(201, $reply->getStatusCode());
        $replyUrl = $general.'/'.$data($reply)['data']['id'];

        $this->assertConcurrentChannelUpdates($url, $scope, $member, $original, $appKey);
        $this->assertSame(204, $write('DELETE', $url, $student, 'delete-message', version: 2)->getStatusCode());
        $this->assertSame(204, $write('DELETE', $url, $student, 'delete-message', version: 2)->getStatusCode());
        $tombstone = $data($send('GET', $url, $owner))['data'];
        $this->assertSame('', $tombstone['body']);
        $this->assertNotNull($tombstone['deletedAt']);
        $reply = $data($send('GET', $replyUrl, $student))['data'];
        $this->assertSame($original, $reply['replyTo']);
        $this->assertTrue($reply['replyToDeleted']);
        $this->assertSame([], $data($send('GET', $general.'?q=Original', $owner))['data']);
        $this->assertSame(404, $write('POST', $general, $owner, 'deleted-reply', ['body' => 'Late reply', 'replyTo' => $original])->getStatusCode());

        $channel = $scope->channels()->where('channel_key', 'general')->sole();
        $channel->posts()->forceCreateMany(array_fill(0, 31, [
            'author_user_id' => $teacher->id, 'body' => 'Page fixture', 'created_at' => '2026-01-01 00:00:00.123456',
        ]));
        $first = $data($send('GET', $general, $student));
        $this->assertCount(30, $first['data']);
        $this->assertNotNull($first['nextCursor']);
        $second = $data($send('GET', $general.'?cursor='.rawurlencode($first['nextCursor']), $student));
        $this->assertCount(3, $second['data']);
        $this->assertSame([], array_intersect(array_column($first['data'], 'id'), array_column($second['data'], 'id')));
        $this->assertNull($second['nextCursor']);
        $invalidCursor = rtrim(strtr(base64_encode('{"_pointsToNextItems":true}'), '+/', '-_'), '=');
        $this->assertSame(422, $send('GET', $general.'?cursor='.$invalidCursor, $student)->getStatusCode());

        $scope->memberships()->where('user_id', $member->id)->delete();
        $this->assertSame(404, $send('GET', $general, $student)->getStatusCode());
        $this->assertSame(404, $write('POST', $general, $student, 'message', ['body' => 'Original discussion'])->getStatusCode());
    }

    private function assertConcurrentChannelUpdates(string $url, Workspace $scope, User $member, string $post, string $appKey): void
    {
        $script = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
[, $path, $workspace, $user, $post, $key] = $argv;
$request = App\Http\Requests\ChannelPostRequest::create($path, 'PATCH', ['body' => 'Edit '.$key], server: [
    'HTTP_IDEMPOTENCY_KEY' => $key, 'HTTP_IF_MATCH' => '"1"',
]);
$request->setUserResolver(fn () => App\Models\User::findOrFail($user));
$request->setRouteResolver(fn () => $app->make('router')->getRoutes()->match($request));
$request->setValidator($app->make('validator')->make($request->all(), $request->rules()));
try {
    $app->make(App\Http\Controllers\ChannelController::class)->update($request, $workspace, 'general', $post);
    echo '200';
} catch (Symfony\Component\HttpKernel\Exception\HttpException $error) {
    echo $error->getStatusCode();
}
PHP;
        $processes = array_map(fn (string $key) => new Process([
            PHP_BINARY, '-r', $script, $url, (string) $scope->id, (string) $member->id, $post, $key,
        ], base_path(), [
            'APP_ENV' => 'testing', 'APP_KEY' => $appKey, 'DB_CONNECTION' => 'mysql_testing',
            'DB_TEST_PORT' => (string) config('database.connections.mysql_testing.port'),
            'DB_TEST_PASSWORD' => config('database.connections.mysql_testing.password'),
        ], timeout: 15), ['channel-race-a', 'channel-race-b']);

        $this->assertSame(['200', '412'], $this->concurrentResults($processes));
    }
}
