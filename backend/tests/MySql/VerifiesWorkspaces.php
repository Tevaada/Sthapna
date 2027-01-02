<?php

namespace Tests\MySql;

use App\Models\Project;
use App\Models\Submission;
use App\Models\Task;
use App\Models\TaskAssignment;
use App\Models\User;
use App\Services\WorkspaceMutation;
use App\Services\WorkspaceService;
use GuzzleHttp\Cookie\CookieJar;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Symfony\Component\Process\Process;

trait VerifiesWorkspaces
{
    private function assertWorkspaceHttp(callable $send, CookieJar $student, string $httpKey): void
    {
        $this->assertWorkspaceRollback();
        $password = bin2hex(random_bytes(20));
        $owner = new CookieJar;
        $teacher = new CookieJar;
        foreach ([$owner, $teacher] as $jar) {
            $account = User::factory()->teacher()->create(['password' => $password]);
            $this->assertSame(204, $send('GET', '/sanctum/csrf-cookie', $jar)->getStatusCode());
            $this->assertSame(200, $send('POST', '/login', $jar, ['email' => $account->email, 'password' => $password])->getStatusCode());
        }
        $body = fn ($response) => json_decode((string) $response->getBody(), true, flags: JSON_THROW_ON_ERROR)['data'];
        $write = fn ($method, $path, $jar, $input, $key, $version = null) => $send(
            $method, '/api/v1'.$path, $jar, $input, true, array_filter([
                'Idempotency-Key' => $key, 'If-Match' => $version === null ? null : '"'.$version.'"',
            ]),
        );
        $name = ['name' => 'Isolated workspace', 'visibility' => 'public'];
        $this->assertSame(403, $write('POST', '/workspaces', $student, $name, 'deny')->getStatusCode());
        $response = $write('POST', '/workspaces', $owner, $name, 'create');
        $this->assertSame(201, $response->getStatusCode());
        $workspace = $body($response);
        $path = '/workspaces/'.$workspace['id'];
        $this->assertSame(3, DB::table('channels')->where('workspace_id', $workspace['id'])->count());
        $this->assertSame($workspace['id'], $body($write('POST', '/workspaces', $owner, $name, 'create'))['id']);
        $this->assertSame(409, $write('POST', '/workspaces', $owner, ['name' => 'Other'], 'create')->getStatusCode());
        $this->assertSame(404, $send('GET', '/api/v1'.$path, $teacher)->getStatusCode());
        $this->assertSame([], $body($send('GET', '/api/v1/workspaces?q=Isolated', $teacher)));
        $this->assertSame($workspace['id'], $body($send('GET', '/api/v1/workspaces?q=Isolated', $owner))[0]['id']);
        $this->assertSame(412, $write('PATCH', $path, $owner, ['description' => 'stale'], 'stale', 99)->getStatusCode());
        $edited = $body($write('PATCH', $path, $owner, ['description' => 'updated'], 'update', $workspace['version']));
        $this->assertSame('updated', $edited['description']);
        $rotated = $body($write('POST', $path.'/invitation', $owner, [], 'rotate', $edited['version']));
        $this->assertNotSame($workspace['inviteCode'], $rotated['inviteCode']);
        $this->assertSame(422, $write('POST', '/workspace-joins', $teacher, ['inviteCode' => $workspace['inviteCode']], 'old')->getStatusCode());
        $this->assertConcurrentJoin($workspace['id'], $rotated['inviteCode'], $httpKey);
        $join = ['inviteCode' => strtolower($rotated['inviteCode'])];
        $joined = $write('POST', '/workspace-joins', $teacher, $join, 'join');
        $this->assertSame(201, $joined->getStatusCode());
        $membership = $body($joined);
        $this->assertSame('member', $membership['membershipRole']);
        $this->assertArrayNotHasKey('inviteCode', $membership);
        $this->assertSame(201, $write('POST', '/workspace-joins', $teacher, $join, 'join')->getStatusCode());
        $this->assertSame(409, $write('POST', '/workspace-joins', $teacher, $join, 'duplicate')->getStatusCode());
        $this->assertSame(403, $write('DELETE', $path, $teacher, null, 'foreign-delete', $membership['version'])->getStatusCode());
        $roster = $body($send('GET', '/api/v1'.$path.'/memberships', $teacher));
        $this->assertCount(3, $roster);
        $this->assertArrayNotHasKey('email', $roster[0]['user']);
        $this->assertSame(204, $write('DELETE', $path.'/memberships/me', $teacher, null, 'leave', $membership['version'])->getStatusCode());
        $this->assertSame(404, $write('POST', '/workspace-joins', $teacher, $join, 'join')->getStatusCode());
        $studentWorkspace = $body($write('POST', '/workspace-joins', $student, $join, 'student-join'));
        $roster = $body($send('GET', '/api/v1'.$path.'/memberships', $owner));
        $studentId = $body($send('GET', '/api/v1/me', $student))['id'];
        $studentMembership = collect($roster)->firstWhere('userId', $studentId);
        $project = Project::factory()->create(['workspace_id' => $workspace['id']]);
        $task = Task::factory()->for($project)->create();
        DB::table('project_memberships')->insert([
            'workspace_id' => $workspace['id'], 'project_id' => $project->id, 'user_id' => $studentMembership['userId'],
        ]);
        $assignment = TaskAssignment::factory()->for($task)->create(['user_id' => $studentMembership['userId']]);
        $submission = Submission::factory()->for($task)->create(['submitted_by_user_id' => $studentMembership['userId']]);
        $this->assertSame(204, $write('DELETE', $path.'/memberships/'.$studentMembership['id'], $owner, null, 'remove', $studentWorkspace['version'])->getStatusCode());
        $this->assertDatabaseMissing('task_assignments', ['id' => $assignment->id]);
        $this->assertDatabaseMissing('project_memberships', ['project_id' => $project->id, 'user_id' => $studentMembership['userId']]);
        $this->assertDatabaseHas('submissions', ['id' => $submission->id]);
        $this->assertSame(404, $send('GET', '/api/v1'.$path, $student)->getStatusCode());
        $version = $body($send('GET', '/api/v1'.$path, $owner))['version'];
        DB::table('workspace_invitations')->where('workspace_id', $workspace['id'])->update(['expires_at' => now()->subMinute()]);
        $this->assertSame(422, $write('POST', '/workspace-joins', $student, $join, 'expired')->getStatusCode());
        $revoked = $body($write('DELETE', $path.'/invitation', $owner, null, 'revoke', $version));
        $this->assertNull($revoked['inviteCode']);
        $this->assertSame(422, $write('POST', '/workspace-joins', $student, $join, 'revoked')->getStatusCode());
        $this->assertSame(204, $write('DELETE', $path, $owner, null, 'delete', $revoked['version'])->getStatusCode());
        $this->assertSame(204, $write('DELETE', $path, $owner, null, 'delete', $revoked['version'])->getStatusCode());
        $this->assertSame(404, $send('GET', '/api/v1'.$path, $owner)->getStatusCode());
        $this->assertDatabaseMissing('submissions', ['id' => $submission->id]);
        $this->assertWorkspaceAccessExtension($send, $write, $body, $owner, $teacher, $student);
        $this->assertProjectHttp($send, $write, $body, $owner, $teacher, $student);
    }

    private function assertWorkspaceAccessExtension(callable $send, callable $write, callable $body, CookieJar $owner, CookieJar $teacher, CookieJar $student): void
    {
        $team = $body($write('POST', '/workspaces', $owner, ['name' => 'Private team'], 'private-create'));
        $this->assertSame('private', $team['visibility']);
        $path = '/workspaces/'.$team['id'];
        $this->assertSame([], $body($send('GET', '/api/v1/workspace-discovery?q=Private%20team', $student)));
        $token = ['linkToken' => $team['inviteLinkToken']];
        $preview = $body($send('POST', '/api/v1/workspace-invitation-preview', $student, $token));
        $this->assertSame(['id', 'name', 'description', 'visibility'], array_keys($preview));
        $pending = $write('POST', '/workspace-joins', $student, $token, 'private-join');
        $this->assertSame(202, $pending->getStatusCode());
        $first = $body($pending);
        $duplicate = $body($write('POST', '/workspace-joins', $student, ['inviteCode' => $team['inviteCode']], 'private-duplicate'));
        $this->assertSame($first['id'], $duplicate['id']);
        $this->assertSame(404, $send('GET', '/api/v1'.$path, $student)->getStatusCode());
        $this->assertSame('pending', $body($send('GET', '/api/v1/workspace-join-requests', $student))[0]['status']);
        $this->assertSame(204, $write('DELETE', '/workspace-join-requests/'.$first['id'], $student, null, 'cancel')->getStatusCode());
        $third = $body($write('POST', '/workspace-joins', $student, $token, 'private-repeat'));
        $this->assertNotSame($first['id'], $third['id']);
        $thirdPath = $path.'/join-requests/'.$third['id'];
        $this->assertSame(204, $write('PATCH', $thirdPath, $owner, ['status' => 'rejected'], 'reject')->getStatusCode());
        $this->assertSame(404, $send('GET', '/api/v1'.$path, $student)->getStatusCode());
        $teacherProfile = $body($send('GET', '/api/v1/me', $teacher));
        $studentProfile = $body($send('GET', '/api/v1/me', $student));
        $lookup = $body($send('POST', '/api/v1'.$path.'/member-lookup', $owner, ['email' => $teacherProfile['email']]));
        $this->assertSame(['id', 'fullName', 'role'], array_keys($lookup));
        $this->assertNull($body($send('POST', '/api/v1'.$path.'/member-lookup', $owner, ['email' => 'absent@example.invalid'])));
        $this->assertSame(204, $write('POST', $path.'/memberships', $owner, ['userIds' => [$lookup['id']]], 'add-teacher')->getStatusCode());
        $members = $body($send('GET', '/api/v1'.$path.'/memberships', $owner));
        $teacherMembership = collect($members)->firstWhere('userId', $lookup['id']);
        $designation = $path.'/memberships/'.$teacherMembership['id'];
        $this->assertSame(403, $write('PATCH', $designation, $teacher, ['designation' => 'administrator'], 'self-promote')->getStatusCode());
        $this->assertSame(204, $write('PATCH', $designation, $owner, ['designation' => 'administrator'], 'appoint')->getStatusCode());
        $version = $body($send('GET', '/api/v1'.$path, $teacher))['version'];
        $this->assertSame(403, $write('PATCH', $path, $teacher, ['visibility' => 'public'], 'admin-visibility', $version)->getStatusCode());
        $this->assertSame(403, $write('DELETE', $path, $teacher, null, 'admin-delete', $version)->getStatusCode());
        $ownerMember = collect($members)->firstWhere('role', 'owner');
        $this->assertSame(409, $write('DELETE', $path.'/memberships/'.$ownerMember['id'], $teacher, null, 'remove-owner', $version)->getStatusCode());

        $rotation = $body($write('POST', $path.'/invitation', $teacher, [], 'admin-rotate', $version));
        $this->assertSame(422, $send('POST', '/api/v1/workspace-invitation-preview', $student, $token)->getStatusCode());
        $link = ['linkToken' => $rotation['inviteLinkToken']];
        $newRequest = $body($write('POST', '/workspace-joins', $student, $link, 'new-request'));
        $extra = User::factory()->create();
        $this->assertSame(204, $write('POST', $path.'/memberships', $teacher, [
            'userIds' => [$studentProfile['id'], (string) $extra->id],
        ], 'direct-batch')->getStatusCode());
        $this->assertDatabaseHas('workspace_join_requests', ['id' => $newRequest['id'], 'status' => 'approved']);
        $this->assertSame(200, $send('GET', '/api/v1'.$path, $student)->getStatusCode());
        $ownerId = $body($send('GET', '/api/v1/me', $owner))['id'];
        $this->assertConcurrentApproval($team['id'], $ownerId, $lookup['id']);
        $this->assertSame(204, $write('PATCH', $designation, $owner, ['designation' => 'member'], 'demote')->getStatusCode());
        $this->assertSame(403, $send('GET', '/api/v1'.$path.'/join-requests', $teacher)->getStatusCode());
        $version = $body($send('GET', '/api/v1'.$path, $owner))['version'];
        $public = $body($write('PATCH', $path, $owner, ['visibility' => 'public'], 'make-public', $version));
        $this->assertSame('public', $public['visibility']);
        $this->assertSame($team['id'], $body($send('GET', '/api/v1/workspace-discovery?q=Private%20team', $student))[0]['id']);
        $version = $body($send('GET', '/api/v1'.$path, $owner))['version'];
        $this->assertSame(204, $write('DELETE', $path.'/memberships/me', $student, null, 'public-leave', $version)->getStatusCode());
        $this->assertSame(201, $write('POST', $path.'/join', $student, null, 'public-direct')->getStatusCode());
    }

    private function assertConcurrentApproval(string $workspace, string $owner, string $administrator): void
    {
        $candidate = User::factory()->create();
        $join = DB::table('workspace_join_requests')->insertGetId([
            'workspace_id' => $workspace, 'applicant_user_id' => $candidate->id, 'method' => 'link',
        ]);
        $command = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
$actor = App\Models\User::findOrFail($argv[1]);
$request = Illuminate\Http\Request::create('/api/v1/workspaces/'.$argv[2].'/join-requests/'.$argv[3], 'PATCH',
    ['status' => 'approved'], server: ['HTTP_IDEMPOTENCY_KEY' => 'approval-race']);
$request->setUserResolver(fn () => $actor);
$request->setRouteResolver(fn () => $app->make('router')->getRoutes()->getByName('workspaces.requests.decide'));
try {
    echo $app->make(App\Http\Controllers\WorkspaceAccessController::class)
        ->decision($request, $argv[2], $argv[3])->getStatusCode();
} catch (Symfony\Component\HttpKernel\Exception\HttpException $error) {
    echo $error->getStatusCode();
}
PHP;
        $environment = [
            'APP_ENV' => 'testing', 'DB_CONNECTION' => 'mysql_testing',
            'DB_TEST_PORT' => (string) config('database.connections.mysql_testing.port'),
            'DB_TEST_PASSWORD' => config('database.connections.mysql_testing.password'),
            'APP_KEY' => config('app.key'),
        ];
        $processes = array_map(fn (string $actor) => new Process(
            [PHP_BINARY, '-r', $command, $actor, $workspace, (string) $join], base_path(), $environment, timeout: 15,
        ), [$owner, $administrator]);
        $this->assertSame(['204', '409'], $this->concurrentResults($processes));
        $this->assertDatabaseHas('workspace_join_requests', ['id' => $join, 'status' => 'approved']);
        $this->assertSame(1, DB::table('workspace_memberships')->where('workspace_id', $workspace)->where('user_id', $candidate->id)->count());
    }

    private function assertWorkspaceRollback(): void
    {
        $teacher = User::factory()->teacher()->create();
        $request = Request::create('/api/v1/workspaces', 'POST', server: ['HTTP_IDEMPOTENCY_KEY' => 'rollback-test']);
        $request->setUserResolver(fn () => $teacher);
        $request->setRouteResolver(fn () => app('router')->getRoutes()->getByName('workspaces.store'));
        $input = ['name' => 'Rollback fixture'];
        $service = app(WorkspaceService::class);
        $mutations = app(WorkspaceMutation::class);
        try {
            $mutations->run($request, $input, function ($actor) use ($service, $input): never {
                $service->create($actor, $input);
                throw new RuntimeException('Synthetic rollback');
            }, 201);
            $this->fail('Expected the synthetic write to roll back.');
        } catch (RuntimeException $error) {
            $this->assertSame('Synthetic rollback', $error->getMessage());
        }
        $this->assertDatabaseMissing('workspaces', ['owner_user_id' => $teacher->id]);
        $this->assertDatabaseMissing('mutation_receipts', ['actor_user_id' => $teacher->id, 'idempotency_key' => 'rollback-test']);
        $id = $mutations->run($request, $input, fn ($actor) => (string) $service->create($actor, $input)->id, 201);
        $this->assertDatabaseHas('workspaces', ['id' => $id, 'owner_user_id' => $teacher->id]);
    }

    private function assertConcurrentJoin(string $workspace, string $code, string $httpKey): void
    {
        $candidate = User::factory()->create();
        $command = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
try {
    $app->make('db')->transaction(function () use ($app, $argv) {
        $user = App\Models\User::whereKey($argv[1])->lockForUpdate()->firstOrFail();
        $app->make(App\Services\WorkspaceService::class)->join($user, getenv('WORKSPACE_TEST_INVITE'));
    });
    echo 'joined';
} catch (Symfony\Component\HttpKernel\Exception\HttpException $error) {
    echo $error->getStatusCode();
}
PHP;
        $environment = [
            'APP_ENV' => 'testing', 'DB_CONNECTION' => 'mysql_testing',
            'DB_TEST_PORT' => (string) config('database.connections.mysql_testing.port'),
            'DB_TEST_PASSWORD' => config('database.connections.mysql_testing.password'),
            'APP_KEY' => $httpKey, 'WORKSPACE_TEST_INVITE' => $code,
        ];
        $processes = array_map(fn () => new Process(
            [PHP_BINARY, '-r', $command, (string) $candidate->id], base_path(), $environment, timeout: 15,
        ), [1, 2]);
        $this->assertSame(['409', 'joined'], $this->concurrentResults($processes));
        $this->assertSame(1, DB::table('workspace_memberships')->where('workspace_id', $workspace)->where('user_id', $candidate->id)->count());
    }

    private function concurrentResults(array $processes): array
    {
        try {
            foreach ($processes as $process) {
                $process->start();
            }
            $results = [];
            foreach ($processes as $process) {
                $this->assertSame(0, $process->wait());
                $results[] = $process->getOutput();
            }
            sort($results);

            return $results;
        } finally {
            foreach ($processes as $process) {
                $process->stop();
            }
        }
    }
}
