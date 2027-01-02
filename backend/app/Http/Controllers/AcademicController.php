<?php

namespace App\Http\Controllers;

use App\Http\Requests\AcademicRequest;
use App\Http\Requests\VersionPrecondition;
use App\Http\Resources\SubmissionResource;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use App\Services\AcademicService;
use App\Services\PrivateEvidence;
use App\Services\WorkspaceMutation;
use App\Services\WorkspaceService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\HeaderUtils;
use Throwable;

class AcademicController
{
    public function __construct(
        private AcademicService $academic,
        private WorkspaceService $workspaces,
        private WorkspaceMutation $mutations,
        private PrivateEvidence $files,
    ) {}

    public function assignments(AcademicRequest $request, string $workspace)
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);
        abort_if($actor->can('manage', $scope), 403);
        $filters = $request->validated();
        $source = $this->academic->assignments($scope, $actor);
        if (isset($filters['q'])) {
            $source->whereRaw('LOCATE(?, tasks.title) > 0', [$filters['q']]);
        }
        if (isset($filters['project'])) {
            $source->where('tasks.project_id', $filters['project']);
        }
        $query = Task::query()->fromSub($source->toBase(), 'assignment_rows')->with('project:id,name');
        $summary = $this->summary($query, ['upcoming', 'overdue', 'pending', 'revision', 'completed']);

        $page = $query->when(isset($filters['category']), fn ($rows) => $rows->where('academic_category', $filters['category']))
            ->orderBy('due_date')->orderBy('id')->paginate(20)->withQueryString()->through($this->assignmentData(...));

        return [...$page->toArray(), 'summary' => $summary];
    }

    public function assignment(Request $request, string $workspace, string $task)
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);
        abort_if($actor->can('manage', $scope), 403);
        $record = $this->academic->assignments($scope, $actor)->where('tasks.id', $task)->firstOrFail();

        return ['data' => $this->assignmentData($record)];
    }

    public function queue(AcademicRequest $request, string $workspace)
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);
        Gate::forUser($actor)->authorize('manage', $scope);
        $filters = $request->validated();
        $source = $this->academic->queue($scope);
        if (isset($filters['q'])) {
            $source->where(fn ($rows) => $rows->whereHas('task', fn ($tasks) => $tasks->whereRaw('LOCATE(?, title) > 0', [$filters['q']]))
                ->orWhereHas('author', fn ($users) => $users->whereRaw('LOCATE(?, name) > 0', [$filters['q']])));
        }
        if (isset($filters['project'])) {
            $source->whereHas('task', fn ($tasks) => $tasks->where('project_id', $filters['project']));
        }
        $query = Submission::query()->fromSub($source->toBase(), 'queue_rows')
            ->with(['task:id,project_id,title', 'task.project:id,name', 'author:id,name']);
        $summary = $this->summary($query, ['pending', 'approved', 'revision']);
        $page = $query->when(isset($filters['category']), fn ($rows) => $rows->where('academic_category', $filters['category']))
            ->latest('submitted_at')->latest('id')->paginate(20)->withQueryString()->through(fn (Submission $row) => [
                'id' => (string) $row->id, 'taskId' => (string) $row->task_id, 'title' => $row->task->title,
                'projectId' => (string) $row->task->project_id, 'projectName' => $row->task->project->name,
                'authorId' => (string) $row->submitted_by_user_id, 'authorName' => $row->author->name,
                'attemptNumber' => $row->attempt_number, 'category' => $row->academic_category,
                'submittedAt' => $row->submitted_at->toISOString(),
            ]);

        return [...$page->toArray(), 'summary' => $summary];
    }

    public function history(AcademicRequest $request, string $workspace, string $task)
    {
        $actor = $request->user('web');
        $record = $this->academic->task($this->workspaces->resolve($actor, $workspace), $actor, $task);
        $rows = $this->academic->history($record, $actor);
        if ($request->query('author') !== null) {
            $author = $request->validate(['author' => ['required', 'string', 'regex:/\A[1-9][0-9]{0,19}\z/']])['author'];
            $rows->where('submitted_by_user_id', $author);
        }

        return SubmissionResource::collection($this->academic->evidence($rows)->latest('submitted_at')->latest('id')->paginate(10)->withQueryString());
    }

    public function show(Request $request, string $workspace, string $task, string $submission): SubmissionResource
    {
        $actor = $request->user('web');
        $record = $this->academic->task($this->workspaces->resolve($actor, $workspace), $actor, $task);
        $attempt = $this->academic->evidence($this->academic->history($record, $actor))->findOrFail($submission);

        return SubmissionResource::make($attempt);
    }

    public function submit(AcademicRequest $request, string $workspace, string $task)
    {
        $actor = $request->user('web');
        $record = $this->academic->task($this->workspaces->resolve($actor, $workspace), $actor, $task);
        Gate::forUser($actor)->authorize('submit', [Submission::class, $record]);
        $version = VersionPrecondition::read($request);
        $data = ['notes' => $request->validated('notes') ?? '', 'links' => $request->validated('links') ?? []];
        $uploads = $request->file('attachments', []);
        $metadata = array_map($this->files->inspect(...), $uploads);
        $staged = [];
        try {
            foreach ($uploads as $position => $upload) {
                $this->files->stage($upload, $metadata[$position], $staged);
            }
            $id = $this->mutations->run($request, [...$data, 'files' => $metadata, 'version' => $version], function (User $lockedActor) use ($workspace, $task, $version, $data, $staged): string {
                $scope = $this->workspaces->locked($lockedActor, $workspace);
                $current = $this->academic->task($scope, $lockedActor, $task, lock: true);
                VersionPrecondition::check((int) $current->version, $version);

                return $this->academic->submit($current, $lockedActor, $data, $staged);
            }, 201);
        } finally {
            foreach ($staged as $fileId) {
                try {
                    $this->files->discard($fileId);
                } catch (Throwable) {
                    // The registry retains failed cleanup for the scheduled sweeper.
                }
            }
        }

        return $this->show($request, $workspace, $task, $id)->response()->setStatusCode(201);
    }

    public function review(AcademicRequest $request, string $workspace, string $task, string $submission): SubmissionResource
    {
        $actor = $request->user('web');
        Gate::forUser($actor)->authorize('manage', $this->workspaces->resolve($actor, $workspace));
        $version = VersionPrecondition::read($request);
        $data = ['decision' => $request->validated('decision'), 'feedback' => $request->validated('feedback') ?? ''];
        $this->mutations->run($request, [...$data, 'version' => $version], function (User $lockedActor) use ($workspace, $task, $submission, $version, $data): string {
            $scope = $this->workspaces->locked($lockedActor, $workspace);
            $record = $this->academic->task($scope, $lockedActor, $task, lock: true);
            VersionPrecondition::check((int) $record->version, $version);

            return $this->academic->review($record, $lockedActor, $submission, $data);
        }, 200);

        return $this->show($request, $workspace, $task, $submission);
    }

    public function download(Request $request, string $workspace, string $task, string $submission, string $attachment)
    {
        $actor = $request->user('web');
        [$name, $bytes] = DB::transaction(function () use ($actor, $workspace, $task, $submission, $attachment): array {
            $actor = User::whereKey($actor->id)->lockForUpdate()->firstOrFail();
            abort_if($actor->disabled_at !== null, 401);
            $scope = $this->workspaces->locked($actor, $workspace);
            $record = $this->academic->task($scope, $actor, $task);
            $attempt = $this->academic->history($record, $actor)->findOrFail($submission);
            $file = $attempt->attachments()->findOrFail($attachment)->file;
            abort_unless($file->state === 'ready', 404);

            return [$file->original_name, $this->files->verifiedBytes($file)];
        });
        $fallback = preg_replace('/[^a-zA-Z0-9._-]/', '_', Str::ascii($name)) ?: 'attachment';

        return response($bytes, 200, [
            'Content-Type' => 'application/octet-stream',
            'Content-Disposition' => HeaderUtils::makeDisposition('attachment', $name, $fallback),
            'Content-Length' => (string) strlen($bytes), 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'no-store',
        ]);
    }

    private function assignmentData(Task $task): array
    {
        return [
            'taskId' => (string) $task->id, 'title' => $task->title, 'description' => $task->description,
            'projectId' => (string) $task->project_id, 'projectName' => $task->project->name,
            'startDate' => $task->start_date?->format('Y-m-d'), 'dueDate' => $task->due_date?->format('Y-m-d'),
            'status' => $task->status, 'priority' => $task->priority, 'version' => (int) $task->version,
            'category' => $task->academic_category,
            'latestSubmissionId' => $task->latest_submission_id === null ? null : (string) $task->latest_submission_id,
            'latestAttemptNumber' => $task->latest_attempt_number,
        ];
    }

    private function summary($query, array $categories): array
    {
        $counts = (clone $query)->select('academic_category')->selectRaw('COUNT(*) AS total')
            ->groupBy('academic_category')->pluck('total', 'academic_category')->map(fn ($count) => (int) $count)->all();

        return array_replace(array_fill_keys($categories, 0), $counts);
    }
}
