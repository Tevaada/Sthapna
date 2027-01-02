<?php

namespace Tests\MySql;

use App\Models\Review;
use App\Models\Submission;
use App\Models\Task;
use App\Models\TaskAssignment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;

trait VerifiesProjects
{
    private function assertProjectHttp(callable $send, callable $write, callable $data, $owner, $administrator, $student): void
    {
        $teacherId = $data($send('GET', '/api/v1/me', $administrator))['id'];
        $studentId = $data($send('GET', '/api/v1/me', $student))['id'];
        $team = $data($write('POST', '/workspaces', $owner, ['name' => 'API project workspace'], 'pw'));
        $base = '/workspaces/'.$team['id'];
        $endpoint = $base.'/projects';
        $this->assertSame(204, $write('POST', $base.'/memberships', $owner, ['userIds' => [$studentId, $teacherId]], 'project-team')->getStatusCode());
        $roster = $data($send('GET', '/api/v1'.$base.'/memberships', $owner));
        $admin = collect($roster)->firstWhere('userId', $teacherId);
        $this->assertSame(204, $write('PATCH', $base.'/memberships/'.$admin['id'], $owner, ['designation' => 'administrator'], 'project-admin')->getStatusCode());
        $input = ['name' => 'Semester API project', 'startDate' => '2027-02-01', 'dueDate' => '2027-02-10'];
        $this->assertSame(403, $write('POST', $endpoint, $administrator, $input, 'admin-project')->getStatusCode());
        $this->assertSame(422, $write('POST', $endpoint, $owner, [...$input, 'dueDate' => '2027-02-30'], 'bad-date')->getStatusCode());
        $created = $write('POST', $endpoint, $owner, $input, 'new-project');
        $this->assertSame(201, $created->getStatusCode());
        $project = $data($created);
        $id = $project['id'];
        $path = $endpoint.'/'.$id;
        $this->assertSame(0, $project['progress']);
        $this->assertSame('2027-02-10', $project['dueDate']);
        $this->assertSame($id, $data($write('POST', $endpoint, $owner, $input, 'new-project'))['id']);
        $this->assertSame(409, $write('POST', $endpoint, $owner, [...$input, 'name' => 'Other project'], 'new-project')->getStatusCode());
        $this->assertSame([], $data($send('GET', '/api/v1'.$endpoint, $student)));
        $this->assertSame(404, $send('GET', '/api/v1'.$path, $student)->getStatusCode());
        $this->assertSame(428, $write('PATCH', $path, $owner, ['description' => 'change'], 'no-version')->getStatusCode());
        $this->assertSame(412, $write('PATCH', $path, $owner, ['description' => 'change'], 'stale-version', 99)->getStatusCode());
        $this->assertSame(422, $write('PATCH', $path, $owner, ['startDate' => '2027-02-11'], 'bad-order', $project['version'])->getStatusCode());
        $edited = $data($write('PATCH', $path, $owner, ['description' => 'updated', 'status' => 'in_progress'], 'edit-project', $project['version']));
        $this->assertSame('updated', $edited['description']);
        $this->assertSame($id, $data($send('GET', '/api/v1'.$endpoint.'?q=Semester&status=in_progress', $owner))[0]['id']);
        $elsewhere = $data($write('POST', '/workspaces', $owner, ['name' => 'Other project workspace'], 'other-project-workspace'));
        $this->assertSame(404, $send('GET', '/api/v1/workspaces/'.$elsewhere['id'].'/projects/'.$id, $owner)->getStatusCode());
        $outsider = User::factory()->create();
        $this->assertSame(404, $write('PUT', $path.'/memberships/'.$outsider->id, $owner, null, 'foreign-project-member', $edited['version'])->getStatusCode());
        $this->assertSame(2, count($data($send('GET', '/api/v1'.$path.'/eligible-members', $owner))));

        $ownerId = $data($send('GET', '/api/v1/me', $owner))['id'];
        $this->assertConcurrentProjectMembership($team['id'], $id, $studentId, $ownerId, $edited['version']);
        $current = $data($send('GET', '/api/v1'.$path, $student));
        $this->assertSame($id, $current['id']);
        $this->assertSame(403, $send('GET', '/api/v1'.$path.'/memberships', $student)->getStatusCode());
        $this->assertSame(204, $write('PUT', $path.'/memberships/'.$studentId, $owner, null, 'member-noop', $current['version'])->getStatusCode());
        $roster = $data($send('GET', '/api/v1'.$path.'/memberships', $owner));
        $this->assertCount(1, $roster);
        $this->assertArrayNotHasKey('email', $roster[0]['user']);

        $task = Task::factory()->create(['project_id' => $id, 'status' => 'completed']);
        Task::factory()->create(['project_id' => $id, 'status' => 'pending']);
        Task::factory()->create(['project_id' => $id, 'status' => 'in_progress']);
        $assignment = TaskAssignment::factory()->for($task)->create(['user_id' => $studentId]);
        $submission = Submission::factory()->for($task)->create(['submitted_by_user_id' => $studentId]);
        $review = Review::factory()->for($submission)->create();
        $progress = $data($send('GET', '/api/v1'.$path, $student));
        $this->assertSame(33, $progress['progress']);
        $this->assertSame('in_progress', $progress['status']);
        $this->assertSame(204, $write('DELETE', $path.'/memberships/'.$studentId, $owner, null, 'remove-project-member', $progress['version'])->getStatusCode());
        $this->assertDatabaseMissing('task_assignments', ['id' => $assignment->id]);
        $this->assertDatabaseHas('submissions', ['id' => $submission->id]);
        $this->assertDatabaseHas('reviews', ['submission_id' => $review->submission_id]);
        $this->assertDatabaseHas('task_activities', ['task_id' => $task->id, 'event_type' => 'task.assignee_removed']);
        $this->assertSame(404, $send('GET', '/api/v1'.$path, $student)->getStatusCode());
        $file = DB::table('files')->insertGetId([
            'storage_key' => 'fixture/project-'.bin2hex(random_bytes(8)), 'original_name' => 'project.txt',
            'size_bytes' => 3, 'sha256' => hash('sha256', 'abc', true), 'state' => 'ready',
        ]);
        DB::table('submission_attachments')->insert(['submission_id' => $submission->id, 'file_id' => $file, 'position' => 1]);
        $version = $data($send('GET', '/api/v1'.$path, $owner))['version'];
        $this->assertSame(204, $write('DELETE', $path, $owner, null, 'delete-project', $version)->getStatusCode());
        $this->assertSame(204, $write('DELETE', $path, $owner, null, 'delete-project', $version)->getStatusCode());
        $this->assertSame(404, $send('GET', '/api/v1'.$path, $owner)->getStatusCode());
        $this->assertDatabaseMissing('submissions', ['id' => $submission->id]);
        $this->assertDatabaseHas('files', ['id' => $file, 'state' => 'purge_pending']);
        $this->assertTasksHttp($send, $write, $data, $owner, $administrator, $student, $team['id'], $elsewhere['id']);
    }

    private function assertConcurrentProjectMembership(string $workspace, string $project, string $student, string $owner, int $version): void
    {
        $code = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
[$script,$workspace,$project,$user,$actor,$version,$key] = $argv;
$request = Illuminate\Http\Request::create("/api/v1/workspaces/$workspace/projects/$project/memberships/$user", 'PUT',
    server: ['HTTP_IDEMPOTENCY_KEY' => $key, 'HTTP_IF_MATCH' => '"'.$version.'"']);
$request->setUserResolver(fn () => App\Models\User::findOrFail($actor));
$request->setRouteResolver(fn () => $app->make('router')->getRoutes()->getByName('projects.members.add'));
try {
    echo $app->make(App\Http\Controllers\ProjectController::class)->add($request,$workspace,$project,$user)->getStatusCode();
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
        $processes = array_map(fn ($key) => new Process(
            [PHP_BINARY, '-r', $code, $workspace, $project, $student, $owner, (string) $version, $key],
            base_path(), $environment, timeout: 15,
        ), ['project-race-a', 'project-race-b']);
        $this->assertSame(['204', '412'], $this->concurrentResults($processes));
    }
}
