<?php

namespace Database\Seeders;

use App\Models\Channel;
use App\Models\Project;
use App\Models\ProjectMembership;
use App\Models\Review;
use App\Models\Submission;
use App\Models\Task;
use App\Models\TaskAssignment;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceInvitation;
use App\Models\WorkspaceMembership;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Synthetic fixtures require a local or testing environment.');
        }

        Model::unguarded(fn () => DB::transaction(function (): void {
            $teacher = $this->fixtureUser('teacher', 'Fixture Teacher');
            $students = [
                $this->fixtureUser('student-one', 'Fixture Student One'),
                $this->fixtureUser('student-two', 'Fixture Student Two'),
            ];

            $workspace = Workspace::firstOrCreate([
                'owner_user_id' => $teacher->id,
                'name' => 'Synthetic Phase 7.4 Workspace',
            ]);

            $code = 'DEMO7401';
            WorkspaceInvitation::firstOrCreate(['workspace_id' => $workspace->id], [
                'code_lookup' => hash_hmac('sha256', $code, config('app.key'), true),
                'encrypted_code' => Crypt::encryptString($code),
            ]);

            foreach (['announcements', 'general', 'questions-and-help'] as $key) {
                Channel::firstOrCreate(['workspace_id' => $workspace->id, 'channel_key' => $key]);
            }

            WorkspaceMembership::firstOrCreate(['workspace_id' => $workspace->id, 'user_id' => $teacher->id]);
            $project = Project::firstOrCreate([
                'workspace_id' => $workspace->id,
                'name' => 'Synthetic project',
            ]);

            $task = Task::firstOrCreate(['project_id' => $project->id, 'title' => 'Synthetic task'], [
                'created_by_user_id' => $teacher->id,
                'status' => 'in_progress',
                'start_date' => '2027-01-04',
                'due_date' => '2027-01-11',
            ]);

            foreach ($students as $student) {
                WorkspaceMembership::firstOrCreate(['workspace_id' => $workspace->id, 'user_id' => $student->id]);
                ProjectMembership::firstOrCreate(['project_id' => $project->id, 'user_id' => $student->id], [
                    'workspace_id' => $workspace->id,
                ]);
                TaskAssignment::firstOrCreate(['task_id' => $task->id, 'user_id' => $student->id], [
                    'project_id' => $project->id,
                    'assigned_by_user_id' => $teacher->id,
                ]);
            }

            foreach ([1 => 'revision_required', 2 => 'approved'] as $number => $decision) {
                $submission = Submission::firstOrCreate([
                    'task_id' => $task->id,
                    'submitted_by_user_id' => $students[0]->id,
                    'attempt_number' => $number,
                ], [
                    'notes' => 'Synthetic submission evidence.',
                    'submitted_at' => '2027-01-0'.($number + 4).' 08:00:00',
                ]);
                Review::firstOrCreate(['submission_id' => $submission->id], [
                    'reviewed_by_user_id' => $teacher->id,
                    'decision' => $decision,
                    'feedback' => $number === 1 ? 'Revise the synthetic evidence.' : '',
                    'reviewed_at' => '2027-01-0'.($number + 4).' 09:00:00',
                ]);
            }
        }));
    }

    private function fixtureUser(string $slug, string $name): User
    {
        return User::firstOrCreate(['email' => "fixture-{$slug}@example.invalid"], [
            'name' => $name,
            'global_role' => $slug === 'teacher' ? 'teacher' : 'student',
            'password' => bin2hex(random_bytes(32)),
        ]);
    }
}
