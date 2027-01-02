<?php

namespace Tests\MySql;

use App\Models\Project;
use App\Models\Submission;
use App\Models\Task;
use App\Models\TaskAssignment;
use App\Models\User;
use App\Models\Workspace;
use App\Services\TaskService;
use GuzzleHttp\Cookie\CookieJar;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\Process\Process;

trait VerifiesAcademic
{
    private function assertAcademicHttp(callable $send, CookieJar $student, User $author, string $storage, string $key): void
    {
        $password = bin2hex(random_bytes(20));
        $teacher = User::factory()->teacher()->create(['password' => $password]);
        $other = User::factory()->create(['password' => $password]);
        $owner = new CookieJar;
        $peer = new CookieJar;
        foreach ([[$teacher, $owner], [$other, $peer]] as [$account, $cookies]) {
            $this->assertSame(204, $send('GET', '/sanctum/csrf-cookie', $cookies)->getStatusCode());
            $this->assertSame(200, $send('POST', '/login', $cookies, ['email' => $account->email, 'password' => $password])->getStatusCode());
        }
        $workspace = Workspace::factory()->for($teacher, 'owner')->create();
        $project = Project::factory()->for($workspace)->create();
        $task = Task::factory()->for($project)->create(['status' => 'in_progress']);
        foreach ([$teacher, $author, $other] as $account) {
            DB::table('workspace_memberships')->insert(['workspace_id' => $workspace->id, 'user_id' => $account->id]);
        }
        foreach ([$author, $other] as $account) {
            DB::table('project_memberships')->insert(['workspace_id' => $workspace->id, 'project_id' => $project->id, 'user_id' => $account->id]);
            TaskAssignment::factory()->for($task)->create(['user_id' => $account->id]);
        }
        $base = '/api/v1/workspaces/'.$workspace->id;
        $path = $base.'/tasks/'.$task->id.'/submissions';
        $body = fn ($response) => json_decode((string) $response->getBody(), true, flags: JSON_THROW_ON_ERROR);
        $headers = fn (string $receipt, int $version = 1) => ['Idempotency-Key' => $receipt, 'If-Match' => '"'.$version.'"'];
        $submit = fn ($jar, $input, $receipt) => $send('POST', $path, $jar, $input, true, $headers($receipt));
        $review = fn ($id, $input, $receipt) => $send('POST', $path.'/'.$id.'/review', $owner, $input, true, $headers($receipt));
        $this->assertSame(200, $send('GET', $base.'/assignments/'.$task->id, $student)->getStatusCode());
        $this->assertSame(1, $body($send('GET', $base.'/assignments?category=upcoming', $student))['summary']['upcoming']);
        $this->assertSame(403, $submit($owner, ['notes' => 'Not an assignee'], 'owner-forbidden')->getStatusCode());
        $this->assertSame(422, $submit($student, [], 'empty-evidence')->getStatusCode());
        $this->assertSame(422, $submit($student, ['links' => ['https://user:pass@example.org']], 'invalid-link')->getStatusCode());
        $this->assertSame(422, $submit($student, ['links' => ['https://example.org', 'https://example.org']], 'duplicate-link')->getStatusCode());
        $firstResponse = $submit($student, ['notes' => 'Private evidence'], 'notes-attempt');
        $this->assertSame(201, $firstResponse->getStatusCode());
        $first = $body($firstResponse)['data'];
        $this->assertSame(1, $first['attemptNumber']);
        $this->assertSame($first['id'], $body($submit($student, ['notes' => 'Private evidence'], 'notes-attempt'))['data']['id']);
        $this->assertSame(409, $submit($student, ['notes' => 'Different'], 'notes-attempt')->getStatusCode());
        $this->assertSame(404, $send('GET', $path.'/'.$first['id'], $peer)->getStatusCode());
        $this->assertSame([], $body($send('GET', $path, $peer))['data']);
        $this->assertSame(1, $body($send('GET', $base.'/reviews?category=pending', $owner))['summary']['pending']);
        $this->assertSame(403, $send('GET', $base.'/reviews', $peer)->getStatusCode());
        $this->assertSame(422, $review($first['id'], ['decision' => 'revision_required'], 'no-feedback')->getStatusCode());
        $revised = $review($first['id'], ['decision' => 'revision_required', 'feedback' => 'Please revise.'], 'revision');
        $this->assertSame(200, $revised->getStatusCode());
        $this->assertSame('revision_required', $body($revised)['data']['status']);
        $this->assertSame(404, $send('GET', $path.'/'.$first['id'], $peer)->getStatusCode());
        $this->assertSame(1, $body($send('GET', $base.'/assignments?category=revision', $student))['summary']['revision']);
        $this->assertSame(409, $review($first['id'], ['decision' => 'approved'], 'duplicate-review')->getStatusCode());
        $second = $body($submit($student, ['links' => ['https://example.org/work']], 'linked-revision'))['data'];
        $this->assertSame(2, $second['attemptNumber']);
        $this->assertSame(200, $review($second['id'], ['decision' => 'approved'], 'approval')->getStatusCode());
        $this->assertSame(1, $body($send('GET', $base.'/assignments?category=completed', $student))['summary']['completed']);

        $bytes = "Evidence bytes.\r\nSecond line.\n";
        $parts = [['name' => 'attachments[]', 'contents' => $bytes, 'filename' => 'evidence.txt']];
        $upload = fn ($receipt, $evidence = null) => $send('POST', $path, $peer, null, true, $headers($receipt), $evidence ?? $parts);
        $this->assertSame(422, $upload('bad-extension', [['name' => 'attachments[]', 'contents' => $bytes, 'filename' => 'bad.exe']])->getStatusCode());
        $this->assertSame(422, $upload('bad-content', [['name' => 'attachments[]', 'contents' => $bytes, 'filename' => 'fake.png']])->getStatusCode());
        $private = $storage.'/app/private';
        File::ensureDirectoryExists(dirname($private));
        File::put($private, 'Block the private directory.');
        try {
            $this->assertSame(503, $upload('file-attempt')->getStatusCode());
            $this->assertDatabaseMissing('submissions', ['task_id' => $task->id, 'submitted_by_user_id' => $other->id]);
        } finally {
            File::delete($private);
        }
        $stagedFiles = DB::table('files')->where('storage_key', 'like', 'evidence/%')->where('state', 'staged');
        $stagedBeforeReplay = $stagedFiles->count();
        $fileAttempt = $upload('file-attempt');
        $this->assertSame(201, $fileAttempt->getStatusCode());
        $evidence = $body($fileAttempt)['data'];
        $this->assertSame(1, $evidence['attemptNumber']);
        $this->assertSame($evidence['id'], $body($upload('file-attempt'))['data']['id']);
        $this->assertSame(1, DB::table('submission_attachments')->where('submission_id', $evidence['id'])->count());
        $this->assertSame($stagedBeforeReplay, $stagedFiles->count());
        $download = $path.'/'.$evidence['id'].'/attachments/'.$evidence['attachments'][0]['id'].'/download';
        $forbidden = $send('GET', $download, $student);
        $this->assertSame(404, $forbidden->getStatusCode());
        $retrieved = $send('GET', $download, $owner);
        $this->assertSame(200, $retrieved->getStatusCode());
        $this->assertSame($bytes, (string) $retrieved->getBody());
        $this->assertStringContainsString('attachment', $retrieved->getHeaderLine('Content-Disposition'));
        $fileKey = DB::table('submission_attachments')->join('files', 'files.id', '=', 'submission_attachments.file_id')
            ->where('submission_id', $evidence['id'])->value('storage_key');
        $this->assertFileExists($private.'/'.$fileKey);
        File::put($private.'/'.$fileKey, str_repeat('x', strlen($bytes)));
        $this->assertSame(404, $send('GET', $download, $owner)->getStatusCode());
        File::put($private.'/'.$fileKey, $bytes);
        $combined = $upload('combined-evidence', [
            ['name' => 'notes', 'contents' => 'Combined evidence'],
            ['name' => 'links[]', 'contents' => 'https://example.org/combined'],
            ...$parts,
        ]);
        $this->assertSame(201, $combined->getStatusCode());
        $this->assertSame(2, $body($combined)['data']['attemptNumber']);
        $foreign = Workspace::factory()->for($teacher, 'owner')->create();
        $this->assertSame(404, $send('GET', str_replace($base, '/api/v1/workspaces/'.$foreign->id, $download), $owner)->getStatusCode());
        $this->assertAcademicRace($workspace->id, $task->id, $author->id, $teacher->id, $key);
        $task->assignments()->where('user_id', $other->id)->delete();
        $this->assertSame(404, $send('GET', $download, $peer)->getStatusCode());
        $this->assertSame(404, $upload('revoked-evidence')->getStatusCode());
        $this->assertSame(200, $send('GET', $download, $owner)->getStatusCode());
        $this->assertSame('in_progress', $task->fresh()->status);
        $this->assertSame(0, $body($send('GET', $base.'/projects/'.$project->id, $owner))['data']['progress']);
        $this->assertPendingSubmissionDeletion($workspace, $project, $author);
        $activity = $body($send('GET', $base.'/tasks/'.$task->id.'/activities', $owner))['data'];
        $submissions = DB::table('submissions')->where('task_id', $task->id);
        $reviews = DB::table('reviews')->whereIn('submission_id', (clone $submissions)->select('id'));
        foreach (['task.submission_created' => $submissions->count(), 'task.submission_reviewed' => $reviews->count()] as $event => $expected) {
            $events = $task->activities()->where('event_type', $event)->get();
            $this->assertCount($expected, $events);
            foreach ($events as $entry) {
                $this->assertSame([], $entry->changes);
            }
        }
        $this->assertSame([], $activity[0]['changes']);
        $this->assertSame(204, $send('DELETE', $base.'/tasks/'.$task->id, $owner, null, true, $headers('delete-pending-task'))->getStatusCode());
        $this->assertSame(404, $review($evidence['id'], ['decision' => 'approved'], 'deleted-task-review')->getStatusCode());
        $this->assertSame(404, $send('GET', $download, $owner)->getStatusCode());
        $this->assertSame(2, DB::table('files')->where('storage_key', 'like', 'evidence/%')->where('state', 'purge_pending')->count());
        $root = config('filesystems.disks.evidence.root');
        try {
            config(['filesystems.disks.evidence.root' => $private]);
            Storage::forgetDisk('evidence');
            $stagedFiles->update(['cleanup_after' => now()->subMinute()]);
            $this->artisan('evidence:prune')->assertSuccessful();
            $this->assertSame(0, $stagedFiles->count());
            $this->assertFileDoesNotExist($private.'/'.$fileKey);
            $this->assertSame(0, DB::table('files')->where('storage_key', 'like', 'evidence/%')->where('state', 'purge_pending')->count());
        } finally {
            config(['filesystems.disks.evidence.root' => $root]);
            Storage::forgetDisk('evidence');
        }
    }

    private function assertPendingSubmissionDeletion(Workspace $workspace, Project $project, User $author): void
    {
        $pendingTask = Task::factory()->for($project)->create();
        TaskAssignment::factory()->for($pendingTask)->create(['user_id' => $author->id]);
        $script = <<<'PHP'
require 'vendor/autoload.php';
$app=require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
[$script,$scope,$task,$user]=$argv;
$actor=App\Models\User::findOrFail($user);
$workspaces=$app->make(App\Services\WorkspaceService::class);
$academic=$app->make(App\Services\AcademicService::class);
$academic->task($workspaces->resolve($actor,$scope),$actor,$task);
echo "ready\n";
try {
    $app->make('db')->transaction(function () use ($actor,$scope,$task,$workspaces,$academic) {
        $workspace=$workspaces->locked($actor,$scope);
        $current=$academic->task($workspace,$actor,$task,lock:true);
        $academic->submit($current,$actor,['notes'=>'Pending submission','links'=>[]],[]);
    });
    echo 'created';
} catch (Illuminate\Database\Eloquent\ModelNotFoundException) {
    echo 'missing';
}
PHP;
        $process = new Process([
            PHP_BINARY, '-r', $script, (string) $workspace->id, (string) $pendingTask->id, (string) $author->id,
        ], base_path(), [
            'APP_ENV' => 'testing', 'DB_CONNECTION' => 'mysql_testing',
            'DB_TEST_PORT' => (string) config('database.connections.mysql_testing.port'),
            'DB_TEST_PASSWORD' => config('database.connections.mysql_testing.password'),
        ], timeout: 15);
        try {
            DB::transaction(function () use ($workspace, $pendingTask, $process): void {
                Workspace::whereKey($workspace->id)->lockForUpdate()->firstOrFail();
                $process->start();
                $this->assertTrue($process->waitUntil(fn ($type, $output) => str_contains($output, 'ready')));
                $this->assertTrue($process->isRunning());
                app(TaskService::class)->delete($pendingTask);
            });
            $this->assertSame(0, $process->wait());
            $this->assertStringContainsString('missing', $process->getOutput());
            $this->assertDatabaseMissing('submissions', ['task_id' => $pendingTask->id]);
        } finally {
            $process->stop();
        }
    }

    private function assertAcademicRace(int $workspace, int $task, int $author, int $teacher, string $secret): void
    {
        $script = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
[$script,$workspace,$task,$actor,$mode,$id] = $argv;
$prefix="/api/v1/workspaces/$workspace/tasks/$task/submissions";
$path=$mode==='submit'?$prefix:$prefix.'/'.$id.'/review';
$input=$mode==='submit'?['notes'=>'Concurrent synthetic evidence']:['decision'=>'approved'];
$request=App\Http\Requests\AcademicRequest::create($path,'POST',$input,server:[
    'HTTP_IDEMPOTENCY_KEY'=>getenv('ACADEMIC_RACE_KEY'),'HTTP_IF_MATCH'=>'"1"']);
$request->setUserResolver(fn () => App\Models\User::findOrFail($actor));
$request->setRouteResolver(fn () => $app->make('router')->getRoutes()->getByName('academic.'.$mode));
$request->setValidator($app->make('validator')->make($request->all(),$request->rules()));
try {
    $controller=$app->make(App\Http\Controllers\AcademicController::class);
    if($mode==='submit'){
        echo $controller->submit($request,$workspace,$task)->getStatusCode();
    }else{
        $controller->review($request,$workspace,$task,$id);
        echo '200';
    }
} catch(Symfony\Component\HttpKernel\Exception\HttpException $e){echo $e->getStatusCode();}
PHP;
        $race = function (string $mode, int $user, string $id) use ($script, $workspace, $task, $secret): array {
            $processes = array_map(fn ($suffix) => new Process([
                PHP_BINARY, '-r', $script, (string) $workspace, (string) $task, (string) $user, $mode, $id,
            ], base_path(), [
                'APP_ENV' => 'testing', 'APP_KEY' => $secret, 'DB_CONNECTION' => 'mysql_testing',
                'DB_TEST_PORT' => (string) config('database.connections.mysql_testing.port'),
                'DB_TEST_PASSWORD' => config('database.connections.mysql_testing.password'),
                'ACADEMIC_RACE_KEY' => $mode.'-race-'.$suffix,
            ], timeout: 15), ['a', 'b']);

            return $this->concurrentResults($processes);
        };
        $this->assertSame(['201', '201'], $race('submit', $author, '0'));
        $attempts = Submission::where('task_id', $task)->where('submitted_by_user_id', $author)->orderBy('attempt_number')->get();
        $this->assertSame([1, 2, 3, 4], $attempts->pluck('attempt_number')->all());
        $this->assertSame(['200', '409'], $race('review', $teacher, (string) $attempts->last()->id));
    }
}
