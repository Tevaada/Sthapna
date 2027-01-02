<?php

namespace Tests\MySql;

use App\Models\Channel;
use App\Models\NotificationRead;
use App\Models\Project;
use App\Models\Review;
use App\Models\Submission;
use App\Models\Task;
use App\Models\TaskAssignment;
use App\Models\User;
use App\Models\Workspace;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class DatabaseSchemaTest extends TestCase
{
    use VerifiesAcademic;
    use VerifiesAuthentication;
    use VerifiesChannels;
    use VerifiesProjects;
    use VerifiesTasks;
    use VerifiesWorkspaces;

    private const CONNECTION = 'mysql_testing';

    private const TABLES = [
        'channel_posts', 'channels', 'files', 'mutation_receipts', 'notification_reads',
        'project_memberships', 'projects', 'resources', 'reviews', 'sessions',
        'submission_attachments', 'submission_links', 'submissions', 'task_activities',
        'task_assignments', 'tasks', 'users', 'workspace_invitations', 'workspace_join_requests', 'workspace_memberships', 'workspaces',
    ];

    public function test_migrations_and_integrity_on_isolated_mysql(): void
    {
        $this->assertTrue(app()->environment('testing'));
        $this->assertFalse(app()->configurationIsCached(), 'Clear cached configuration before testing.');
        $this->assertSame(self::CONNECTION, config('database.default'));
        $db = DB::connection(self::CONNECTION);
        $this->assertSame('sthapna_test', $db->getDatabaseName());
        $this->assertSame('sthapna_test_runner', $db->getConfig('username'));
        $this->assertNotEmpty($db->getConfig('password'), 'Configure the isolated MySQL test password.');
        // Use only a fixed database and authenticated local test account before any DDL.
        try {
            $identity = $db->selectOne('SELECT DATABASE() AS schema_name, CURRENT_USER() AS account, VERSION() AS version, @@session.time_zone AS tz');
        } catch (QueryException $error) {
            $this->fail('Isolated MySQL connection rejected. Server error '.($error->errorInfo[1] ?? 'unknown').'.');
        }
        $this->assertSame('sthapna_test', $identity->schema_name);
        $this->assertSame('sthapna_test_runner@localhost', $identity->account);
        $this->assertStringStartsWith('8.4.', $identity->version);
        $this->assertSame('+00:00', $identity->tz);
        $grants = array_map(
            fn ($row) => array_values((array) $row)[0],
            $db->select('SHOW GRANTS'),
        );
        $this->assertCount(2, $grants, 'The test account must have only global USAGE and a test-schema grant.');
        $this->assertCount(1, array_filter($grants, fn ($grant) => str_starts_with($grant, 'GRANT USAGE ON *.* TO ')));
        $this->assertCount(1, array_filter($grants, fn ($grant) => str_contains($grant, ' ON `sthapna_test`.* TO ')
            && ! str_contains($grant, 'WITH GRANT OPTION')));
        $this->assertSame(1, (int) $db->selectOne("SELECT GET_LOCK('sthapna_74_schema_test', 5) AS acquired")->acquired);

        $ownsSchema = false;
        try {
            $this->assertSame([], $this->tables(), 'The isolated schema must be empty before the test.');
            $ownsSchema = true;
            $this->migrate('migrate');
            try {
                $this->assertExpectedTables();
                $this->assertFixturesAndConstraints();
                $this->assertAuthorizationBoundaries();
                $this->assertRealHttpAuthentication();
            } finally {
                $this->migrate('migrate:rollback');
            }
            $this->assertSame(['migrations'], $this->tables());

            $baseline = array_slice(glob('database/migrations/*.php'), 0, 6);
            $this->migrate('migrate', ['--path' => $baseline]);
            $existingOwner = User::factory()->teacher()->create();
            $existing = Workspace::factory()->for($existingOwner, 'owner')->create();
            $membership = DB::table('workspace_memberships')->insertGetId([
                'workspace_id' => $existing->id, 'user_id' => $existingOwner->id,
            ]);
            $this->migrate('migrate');
            try {
                $this->assertExpectedTables();
                $this->assertSame('private', $existing->fresh()->visibility);
                $this->assertDatabaseHas('workspace_memberships', ['id' => $membership, 'workspace_id' => $existing->id, 'designation' => 'member']);
            } finally {
                $this->migrate('migrate:rollback', ['--step' => 7]);
            }
            $this->assertSame(['migrations'], $this->tables());
            Schema::connection(self::CONNECTION)->drop('migrations');
            $this->assertSame([], $this->tables());
        } finally {
            try {
                if ($ownsSchema && $this->tables() === ['migrations'] && DB::table('migrations')->count() === 0) {
                    Schema::connection(self::CONNECTION)->drop('migrations');
                }
            } finally {
                $db->selectOne("SELECT RELEASE_LOCK('sthapna_74_schema_test')");
            }
        }
    }

    private function migrate(string $command, array $options = []): void
    {
        $this->artisan($command, ['--database' => self::CONNECTION, '--force' => true, ...$options])->assertSuccessful();
    }

    private function tables(): array
    {
        return array_map(
            fn ($row) => $row->name,
            DB::select('SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME'),
        );
    }

    private function assertExpectedTables(): void
    {
        $expected = [...self::TABLES, 'migrations'];
        sort($expected);
        $this->assertSame($expected, $this->tables());
        $this->assertSame(21, (int) DB::scalar(
            "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME <> 'migrations' AND ENGINE = 'InnoDB' AND TABLE_COLLATION = 'utf8mb4_0900_ai_ci'",
        ));
    }

    private function assertFixturesAndConstraints(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);
        $this->assertDatabaseCount('users', 3);
        $this->assertDatabaseCount('workspaces', 1);
        $this->assertDatabaseCount('workspace_invitations', 1);
        $this->assertDatabaseCount('channels', 3);
        $this->assertDatabaseCount('submissions', 2);
        $this->assertDatabaseCount('reviews', 2);

        $task = Task::sole();
        $project = $task->project;
        $workspace = $project->workspace;
        $owner = $workspace->owner;
        $assignment = $task->assignments()->orderBy('id')->firstOrFail();
        $student = $assignment->user;
        $submission = $task->submissions()->where('attempt_number', 1)->sole();
        $this->assertSame(2, $task->assignments()->count());
        $this->assertTrue($submission->author->is($student));
        $this->assertTrue($submission->review->reviewer->is($owner));
        $this->assertSame('revision_required', $submission->review->decision);
        $this->assertSame('approved', $task->submissions()->where('attempt_number', 2)->sole()->review->decision);
        $this->assertSame('in_progress', $task->status);
        $this->assertSame('2027-01-11', $task->due_date->format('Y-m-d'));
        $this->assertSame('2027-01-05T08:00:00+00:00', $submission->submitted_at->format(DATE_ATOM));
        $this->assertArrayNotHasKey('notes', $submission->toArray());
        $this->assertArrayNotHasKey('feedback', $submission->review->toArray());
        $this->assertArrayNotHasKey('password', $owner->toArray());

        $other = Workspace::factory()->create(['name' => 'ស្ថាបនា 📚']);
        $this->assertSame('ស្ថាបនា 📚', $other->fresh()->name);
        $otherProject = Project::factory()->for($other)->create();
        $outsider = User::factory()->create();
        DB::table('workspace_memberships')->insert([
            'workspace_id' => $other->id, 'user_id' => $outsider->id,
        ]);
        $this->rejects(1452, fn () => DB::table('project_memberships')->insert([
            'project_id' => $project->id, 'workspace_id' => $other->id, 'user_id' => $outsider->id,
        ]));
        $this->rejects(1452, fn () => DB::table('project_memberships')->insert([
            'project_id' => $project->id, 'workspace_id' => $workspace->id, 'user_id' => $outsider->id,
        ]));
        $this->rejects(1062, fn () => DB::table('workspace_memberships')->insert([
            'workspace_id' => $workspace->id, 'user_id' => $student->id,
        ]));
        $projectMember = $project->memberships()->where('user_id', $student->id)->sole();
        $this->rejects(1062, fn () => DB::table('project_memberships')->insert([
            'project_id' => $project->id, 'workspace_id' => $workspace->id, 'user_id' => $student->id,
        ]));
        DB::table('project_memberships')->insert([
            'project_id' => $otherProject->id, 'workspace_id' => $other->id, 'user_id' => $outsider->id,
        ]);
        $this->rejects(1452, fn () => TaskAssignment::factory()->create([
            'task_id' => $task->id, 'project_id' => $otherProject->id, 'user_id' => $outsider->id,
        ]));
        $this->rejects(1452, fn () => TaskAssignment::factory()->create([
            'task_id' => $task->id, 'project_id' => $project->id, 'user_id' => $outsider->id,
        ]));
        $this->rejects(1062, fn () => TaskAssignment::factory()->create([
            'task_id' => $task->id, 'user_id' => $student->id,
        ]));
        $this->rejects(1062, fn () => Submission::factory()->create([
            'task_id' => $task->id, 'submitted_by_user_id' => $student->id, 'attempt_number' => 1,
        ]));
        $this->rejects(1062, fn () => Review::factory()->for($submission)->create());
        $this->rejects(3819, fn () => Task::factory()->create([
            'project_id' => $project->id, 'start_date' => '2027-02-02', 'due_date' => '2027-02-01',
        ]));
        $this->rejects(3819, fn () => Submission::factory()->create([
            'task_id' => $task->id, 'submitted_by_user_id' => $student->id, 'attempt_number' => 0,
        ]));
        $anotherSubmission = Submission::factory()->for($task)->create();
        $this->assertNotSame($student->id, $anotherSubmission->author->id);
        $this->assertSame(1, $anotherSubmission->attempt_number);
        $this->rejects(3819, fn () => Review::factory()->for($anotherSubmission)->create([
            'decision' => 'revision_required', 'feedback' => '   ',
        ]));
        $evidence = [
            'submission_id' => $submission->id, 'position' => 1,
            'url' => 'https://example.invalid/evidence',
            'url_digest' => hash('sha256', 'https://example.invalid/evidence', true),
        ];
        DB::table('submission_links')->insert($evidence);
        $this->rejects(1062, fn () => DB::table('submission_links')->insert(array_replace($evidence, ['position' => 2])));
        $this->rejects(3819, fn () => DB::table('submission_links')->insert(array_replace($evidence, [
            'position' => 6, 'url_digest' => hash('sha256', 'different link', true),
        ])));
        $fileData = [
            'storage_key' => 'fixture/evidence.txt', 'original_name' => 'evidence.txt',
            'size_bytes' => 3, 'sha256' => hash('sha256', 'abc', true), 'state' => 'ready',
        ];
        $fileId = DB::table('files')->insertGetId($fileData);
        $this->rejects(3819, fn () => DB::table('files')->insert(array_replace($fileData, [
            'storage_key' => 'fixture/empty.txt', 'size_bytes' => 0,
        ])));
        DB::table('submission_attachments')->insert([
            'submission_id' => $submission->id, 'file_id' => $fileId, 'position' => 1,
        ]);
        $this->assertSame('evidence.txt', $submission->attachments()->sole()->file->original_name);
        $this->rejects(1451, fn () => DB::table('files')->where('id', $fileId)->delete());

        $general = $workspace->channels()->where('channel_key', 'general')->sole();
        $foreignChannel = new Channel;
        $foreignChannel->forceFill(['workspace_id' => $other->id, 'channel_key' => 'general'])->save();
        $post = DB::table('channel_posts')->insertGetId([
            'channel_id' => $general->id, 'author_user_id' => $owner->id, 'body' => 'Original',
        ]);
        $this->rejects(1452, fn () => DB::table('channel_posts')->insert([
            'channel_id' => $foreignChannel->id, 'author_user_id' => $owner->id, 'reply_to_post_id' => $post, 'body' => 'Cross-channel',
        ]));

        $read = new NotificationRead;
        $read->forceFill([
            'user_id' => $student->id, 'workspace_id' => $workspace->id,
            'notice_key' => hash('sha256', 'fixture notice', true),
        ])->save();
        $read->read_at = '2027-01-05 12:00:00';
        $read->save();
        $this->assertSame('2027-01-05', $read->fresh()->read_at->format('Y-m-d'));

        $this->rejects(1451, fn () => $projectMember->delete());
        $workspaceMember = $workspace->memberships()->where('user_id', $student->id)->sole();
        $this->rejects(1451, fn () => $workspaceMember->delete());
        $assignment->delete();
        $projectMember->delete();
        $workspaceMember->delete();
        $this->assertTrue($submission->fresh()->author->is($student));
        $this->assertNotNull($submission->fresh()->review);
        $this->assertSame(1, $student->notificationReads()->count());

        $task->delete();
        $this->assertDatabaseCount('submissions', 0);
        $this->assertDatabaseCount('reviews', 0);
        $this->assertDatabaseCount('task_assignments', 0);
        $this->assertDatabaseCount('submission_links', 0);
        $this->assertDatabaseCount('submission_attachments', 0);
        $this->assertDatabaseCount('files', 1);
        $project->delete();
        $workspace->delete();
        $this->assertDatabaseCount('notification_reads', 0);
        $this->assertTrue($other->fresh()->exists);
    }

    private function rejects(int $errorNumber, callable $operation): void
    {
        try {
            $operation();
        } catch (QueryException $error) {
            $this->assertSame($errorNumber, (int) $error->errorInfo[1]);

            return;
        }

        $this->fail("Expected MySQL constraint error {$errorNumber}.");
    }
}
