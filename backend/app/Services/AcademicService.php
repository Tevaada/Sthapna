<?php

namespace App\Services;

use App\Models\File;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Policies\SubmissionPolicy;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AcademicService
{
    public function __construct(private TaskService $tasks, private TaskDeadlines $deadlines) {}

    public function task(Workspace $scope, User $actor, string $id, bool $lock = false): Task
    {
        return $this->tasks->visible($scope, $actor)->when($lock, fn ($rows) => $rows->lockForUpdate())->findOrFail($id);
    }

    public function history(Task $task, User $user): Builder
    {
        $rows = Submission::where('task_id', $task->id);
        if (! $user->can('manage', $task)) {
            $rows->where('submitted_by_user_id', $user->id);
        }

        return $rows;
    }

    public function evidence(Builder $rows): Builder
    {
        return $rows->with(['author:id,name', 'review', 'links' => fn ($links) => $links->orderBy('position'),
            'attachments' => fn ($attachments) => $attachments->orderBy('position'), 'attachments.file']);
    }

    public function assignments(Workspace $scope, User $actor): Builder
    {
        $attempts = DB::table('submissions')->where('submitted_by_user_id', $actor->id)
            ->select('task_id')->selectRaw('MAX(attempt_number) AS last_attempt')->groupBy('task_id');
        $category = "CASE WHEN latest.id IS NOT NULL THEN CASE latest_review.decision WHEN 'approved' THEN 'completed' WHEN 'revision_required' THEN 'revision' ELSE 'pending' END WHEN tasks.status = 'completed' THEN 'completed' WHEN tasks.due_date < ? THEN 'overdue' ELSE 'upcoming' END";

        return $this->tasks->visible($scope, $actor)->select('tasks.*')
            ->whereHas('assignments', fn ($rows) => $rows->where('user_id', $actor->id))
            ->leftJoinSub($attempts, 'attempts', 'attempts.task_id', '=', 'tasks.id')
            ->leftJoin('submissions as latest', function ($join) use ($actor): void {
                $join->on('latest.task_id', '=', 'tasks.id')->on('latest.attempt_number', '=', 'attempts.last_attempt')
                    ->where('latest.submitted_by_user_id', $actor->id);
            })
            ->leftJoin('reviews as latest_review', 'latest_review.submission_id', '=', 'latest.id')
            ->selectRaw($category.' AS academic_category', [$this->deadlines->today])
            ->addSelect('latest.id as latest_submission_id', 'latest.attempt_number as latest_attempt_number')
            ->with('project:id,name');
    }

    public function queue(Workspace $scope): Builder
    {
        return Submission::whereHas('task.project', fn ($project) => $project->where('workspace_id', $scope->id))
            ->leftJoin('reviews as queue_review', 'queue_review.submission_id', '=', 'submissions.id')
            ->select('submissions.*')
            ->selectRaw("CASE queue_review.decision WHEN 'approved' THEN 'approved' WHEN 'revision_required' THEN 'revision' ELSE 'pending' END AS academic_category")
            ->with(['task:id,project_id,title', 'task.project:id,name', 'author:id,name']);
    }

    public function submit(Task $task, User $actor, array $data, array $files): string
    {
        Gate::forUser($actor)->authorize('submit', [Submission::class, $task]);
        $next = Submission::where('task_id', $task->id)->where('submitted_by_user_id', $actor->id)
            ->orderByDesc('attempt_number')->lockForUpdate()->value('attempt_number');
        $submission = $task->submissions()->forceCreate([
            'submitted_by_user_id' => $actor->id, 'attempt_number' => ($next ?? 0) + 1,
            'notes' => $data['notes'],
        ]);
        foreach ($data['links'] as $position => $link) {
            $submission->links()->forceCreate(['position' => $position + 1, 'url' => $link, 'url_digest' => hash('sha256', $link, true)]);
        }
        foreach ($files as $position => $id) {
            $file = File::where('state', 'staged')->where('cleanup_after', '>', now())->lockForUpdate()->find($id);
            abort_unless($file && ! $file->attachment()->exists() && ! $file->resource()->exists(), 409, 'The staged evidence is unavailable.');
            $submission->attachments()->forceCreate(['position' => $position + 1, 'file_id' => $id]);
            $file->forceFill(['state' => 'ready', 'cleanup_after' => null])->save();
        }
        $this->activity($task, $actor, 'task.submission_created');

        return (string) $submission->id;
    }

    public function review(Task $task, User $actor, string $submission, array $input): string
    {
        $attempt = $task->submissions()->lockForUpdate()->findOrFail($submission);
        Gate::forUser($actor)->authorize('review', $attempt);
        abort_if($attempt->review()->lockForUpdate()->first(), 409, 'This attempt was already reviewed.');
        $attempt->review()->forceCreate([
            'reviewed_by_user_id' => $actor->id, 'decision' => $input['decision'], 'feedback' => $input['feedback'],
        ]);
        $this->activity($task, $actor, 'task.submission_reviewed');

        return (string) $attempt->id;
    }

    public function canSubmit(User $actor, Task $task): bool
    {
        return app(SubmissionPolicy::class)->submit($actor, $task);
    }

    private function activity(Task $task, User $actor, string $type): void
    {
        $task->activities()->forceCreate(['actor_user_id' => $actor->id, 'event_type' => $type, 'changes' => []]);
    }
}
