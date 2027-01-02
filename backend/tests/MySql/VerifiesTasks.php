<?php

namespace Tests\MySql;

use App\Models\Review;
use App\Models\Submission;
use App\Models\Task;
use Illuminate\Support\Carbon;
use Symfony\Component\Process\Process;

trait VerifiesTasks
{
    private function assertTasksHttp(callable $send, callable $write, callable $data, $owner, $admin, $student, string $workspace, string $foreign): void
    {
        $base = '/workspaces/'.$workspace;
        $endpoint = $base.'/tasks';
        $ownerId = $data($send('GET', '/api/v1/me', $owner))['id'];
        $studentId = $data($send('GET', '/api/v1/me', $student))['id'];
        $adminId = $data($send('GET', '/api/v1/me', $admin))['id'];
        $project = $data($write('POST', $base.'/projects', $owner, ['name' => 'Task API project'], 'task-api-project'));
        $projectPath = $base.'/projects/'.$project['id'];
        $this->assertSame(204, $write('PUT', $projectPath.'/memberships/'.$studentId, $owner, null, 'task-student', $project['version'])->getStatusCode());
        $date = Carbon::today('Asia/Phnom_Penh');
        $input = [
            'projectId' => $project['id'], 'title' => 'Implement task workflow', 'priority' => 'high',
            'startDate' => $date->copy()->subDays(3)->toDateString(),
            'dueDate' => $date->copy()->subDay()->toDateString(), 'assigneeIds' => [$studentId, $studentId],
        ];
        $this->assertSame(403, $write('POST', $endpoint, $admin, $input, 'admin-task')->getStatusCode());
        $this->assertSame(422, $write('POST', $endpoint, $owner, [...$input, 'dueDate' => '2027-02-30'], 'invalid-task-date')->getStatusCode());
        $created = $write('POST', $endpoint, $owner, $input, 'create-task');
        $this->assertSame(201, $created->getStatusCode());
        $task = $data($created);
        $path = $endpoint.'/'.$task['id'];
        $this->assertSame([$studentId], $task['assigneeIds']);
        $this->assertSame('overdue', $task['deadlineState']);
        $this->assertSame($task['id'], $data($write('POST', $endpoint, $owner, [...$input, 'assigneeIds' => [$studentId]], 'create-task'))['id']);
        $this->assertSame(409, $write('POST', $endpoint, $owner, [...$input, 'title' => 'Different task'], 'create-task')->getStatusCode());
        $this->assertSame(404, $send('GET', '/api/v1/workspaces/'.$foreign.'/tasks/'.$task['id'], $owner)->getStatusCode());
        $this->assertSame(404, $write('PATCH', $path.'/status', $admin, ['status' => 'completed'], 'foreign-status', $task['version'])->getStatusCode());
        $this->assertSame(403, $write('PATCH', $path, $student, ['title' => 'Forbidden edit'], 'student-edit', $task['version'])->getStatusCode());
        $this->assertSame(422, $write('PATCH', $path.'/status', $student, ['status' => 'completed', 'priority' => 'low'], 'escalate-status', $task['version'])->getStatusCode());
        $this->assertSame(422, $write('PATCH', $path, $owner, ['title' => 'Should roll back', 'assigneeIds' => [$adminId]], 'bad-assignee', $task['version'])->getStatusCode());
        $this->assertSame($task['title'], $data($send('GET', '/api/v1'.$path, $owner))['title']);
        $this->assertSame(422, $write('PATCH', $path, $owner, ['startDate' => $date->toDateString()], 'bad-range', $task['version'])->getStatusCode());
        $this->assertSame(412, $write('PATCH', $path, $owner, ['title' => 'Stale update'], 'stale-task', 99)->getStatusCode());
        $project = $data($send('GET', '/api/v1'.$projectPath, $owner));
        $this->assertSame(204, $write('PUT', $projectPath.'/memberships/'.$adminId, $owner, null, 'task-admin', $project['version'])->getStatusCode());
        $eligible = $data($send('GET', '/api/v1'.$projectPath.'/eligible-task-assignees', $owner));
        $this->assertCount(2, $eligible);
        $multi = $data($write('PATCH', $path, $owner, ['assigneeIds' => [$studentId, $adminId], 'description' => 'Assignment update'], 'multi-edit', $task['version']));
        $this->assertCount(2, $multi['assigneeIds']);
        $this->assertSame(403, $write('DELETE', $path, $admin, null, 'admin-task-delete', $multi['version'])->getStatusCode());
        $this->assertCount(2, $data($send('GET', '/api/v1'.$path.'/assignees', $owner)));

        Task::factory()->create(['project_id' => $project['id'], 'due_date' => $date->copy()->addDays(2)->toDateString()]);
        Task::factory()->create(['project_id' => $project['id'], 'due_date' => $date->copy()->addDays(4)->toDateString()]);
        $list = $send('GET', '/api/v1'.$endpoint.'?q=workflow&deadline=overdue&mine=1&sort=priority', $student);
        $payload = json_decode((string) $list->getBody(), true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame($task['id'], $payload['data'][0]['id']);
        $this->assertSame(1, $payload['summary']['total']);
        $this->assertSame($date->toDateString(), $payload['academicToday']);
        $this->assertCount(1, $data($send('GET', '/api/v1'.$endpoint.'?deadline=due_soon&sort=due_date', $owner)));
        $this->assertCount(1, $data($send('GET', '/api/v1'.$endpoint.'?deadline=upcoming', $owner)));

        $this->assertConcurrentTaskStatus($workspace, $task['id'], $ownerId, $studentId, $multi['version']);
        $completed = $data($send('GET', '/api/v1'.$path, $student));
        $this->assertSame('completed', $completed['status']);
        $this->assertSame('completed', $completed['deadlineState']);
        $this->assertSame(33, $data($send('GET', '/api/v1'.$projectPath, $owner))['progress']);
        $submission = Submission::factory()->create(['task_id' => $task['id'], 'submitted_by_user_id' => $studentId]);
        Review::factory()->for($submission)->create();
        $removed = $data($write('DELETE', $path.'/assignees/'.$studentId, $owner, null, 'remove-task-assignee', $completed['version']));
        $this->assertSame([$adminId], $removed['assigneeIds']);
        $this->assertDatabaseHas('submissions', ['id' => $submission->id]);
        $this->assertDatabaseHas('reviews', ['submission_id' => $submission->id]);
        $this->assertSame(404, $write('PATCH', $path.'/status', $student, ['status' => 'pending'], 'revoked-task-status', $removed['version'])->getStatusCode());
        $events = $data($send('GET', '/api/v1'.$path.'/activities', $owner));
        $this->assertSame(2, collect($events)->where('type', 'task.assignee_added')->count());
        $this->assertSame(1, collect($events)->where('type', 'task.status_changed')->count());
        $this->assertSame(1, collect($events)->where('type', 'task.assignee_removed')->count());
        $unassigned = $data($write('PUT', $path.'/assignees', $owner, ['assigneeIds' => []], 'clear-task-assignees', $removed['version']));
        $this->assertSame([], $unassigned['assigneeIds']);
        $this->assertSame(204, $write('DELETE', $path, $owner, null, 'delete-task', $unassigned['version'])->getStatusCode());
        $this->assertSame(204, $write('DELETE', $path, $owner, null, 'delete-task', $unassigned['version'])->getStatusCode());
        $this->assertSame(404, $send('GET', '/api/v1'.$path, $owner)->getStatusCode());
        $this->assertSame(0, $data($send('GET', '/api/v1'.$projectPath, $owner))['progress']);
    }

    private function assertConcurrentTaskStatus(string $workspace, string $task, string $owner, string $student, int $version): void
    {
        $code = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
[$script,$workspace,$task,$actor,$version] = $argv;
$request = App\Http\Requests\TaskRequest::create("/api/v1/workspaces/$workspace/tasks/$task/status", 'PATCH',
    ['status'=>'completed'], server: ['HTTP_IDEMPOTENCY_KEY'=>'race-task-status', 'HTTP_IF_MATCH'=>'"'.$version.'"']);
$request->setUserResolver(fn () => App\Models\User::findOrFail($actor));
$request->setRouteResolver(fn () => $app->make('router')->getRoutes()->getByName('tasks.status'));
$request->setValidator($app->make('validator')->make($request->all(), $request->rules()));
try {
    $app->make(App\Http\Controllers\TaskController::class)->status($request,$workspace,$task);
    echo '200';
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
        $processes = array_map(fn ($actor) => new Process(
            [PHP_BINARY, '-r', $code, $workspace, $task, $actor, (string) $version],
            base_path(), $environment, timeout: 15,
        ), [$owner, $student]);
        $this->assertSame(['200', '412'], $this->concurrentResults($processes));
    }
}
