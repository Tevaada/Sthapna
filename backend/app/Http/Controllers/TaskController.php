<?php

namespace App\Http\Controllers;

use App\Http\Requests\TaskRequest;
use App\Http\Requests\VersionPrecondition;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Models\User;
use App\Services\TaskDeadlines;
use App\Services\TaskService;
use App\Services\WorkspaceMutation;
use App\Services\WorkspaceService;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class TaskController
{
    public function __construct(
        private WorkspaceService $workspaces,
        private TaskService $tasks,
        private WorkspaceMutation $mutations,
        private TaskDeadlines $deadlines,
    ) {}

    public function index(TaskRequest $request, string $workspace)
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);
        $authorized = $this->tasks->visible($scope, $actor);
        $summary = ['total' => (clone $authorized)->count()];
        foreach (TaskRequest::STATUSES as $status) {
            $summary[$status] = (clone $authorized)->where('status', $status)->count();
        }
        foreach (['overdue', 'due_today', 'due_soon', 'upcoming', 'no_deadline'] as $state) {
            $summary['deadlines'][$state] = $this->deadlines->filter(clone $authorized, $state)->count();
        }

        $filters = $request->validated();
        $query = $this->withDetails($authorized);
        if (isset($filters['q'])) {
            $query->where(fn ($rows) => $rows->whereRaw('LOCATE(?, title) > 0', [$filters['q']])
                ->orWhereRaw('LOCATE(?, description) > 0', [$filters['q']]));
        }
        foreach (['project' => 'project_id', 'status' => 'status', 'priority' => 'priority'] as $filter => $column) {
            if (isset($filters[$filter])) {
                $query->where($column, $filters[$filter]);
            }
        }
        if (! empty($filters['mine'])) {
            $query->whereHas('assignments', fn ($rows) => $rows->where('user_id', $actor->id));
        }
        if (isset($filters['deadline'])) {
            $this->deadlines->filter($query, $filters['deadline']);
        }
        match ($filters['sort'] ?? 'default') {
            'newest' => $query->orderByDesc('created_at'),
            'oldest' => $query->orderBy('created_at'),
            'due_date' => $query->orderByRaw('due_date IS NULL')->orderBy('due_date'),
            'priority' => $query->orderByDesc('priority'),
            'title_asc' => $query->orderBy('title'),
            'title_desc' => $query->orderByDesc('title'),
            default => $query,
        };

        return TaskResource::collection($query->orderBy('id')->paginate(20)->withQueryString())
            ->additional(['summary' => $summary, 'academicToday' => $this->deadlines->today]);
    }

    public function show(Request $request, string $workspace, string $task): TaskResource
    {
        return TaskResource::make($this->visibleTask($request, $workspace, $task));
    }

    public function store(TaskRequest $request, string $workspace)
    {
        $input = $this->normalize($request->validated());
        $id = $this->mutations->run($request, $input, function (User $actor) use ($workspace, $input): string {
            $scope = $this->workspaces->locked($actor, $workspace);
            Gate::forUser($actor)->authorize('manage', $scope);
            $project = $scope->projects()->findOrFail($input['projectId']);
            $task = new Task;
            $task->project()->associate($project);
            $task->creator()->associate($actor);

            return (string) $this->tasks->save($task, $actor, $input)->id;
        }, 201);
        Gate::forUser($request->user('web'))->authorize('manage', $this->workspaces->resolve($request->user('web'), $workspace));

        return $this->show($request, $workspace, $id)->response()->setStatusCode(201);
    }

    public function update(TaskRequest $request, string $workspace, string $task): TaskResource
    {
        $input = $this->normalize($request->validated());
        abort_if($input === [], 422, 'Provide a task field to update.');

        return $this->saveChange($request, $workspace, $task, $input);
    }

    public function status(TaskRequest $request, string $workspace, string $task): TaskResource
    {
        return $this->saveChange($request, $workspace, $task, $request->validated(), 'updateStatus');
    }

    public function replace(TaskRequest $request, string $workspace, string $task): TaskResource
    {
        return $this->saveChange($request, $workspace, $task, $this->normalize($request->validated()));
    }

    public function add(Request $request, string $workspace, string $task, string $user): TaskResource
    {
        return $this->singleAssignment($request, $workspace, $task, $user, true);
    }

    public function remove(Request $request, string $workspace, string $task, string $user): TaskResource
    {
        return $this->singleAssignment($request, $workspace, $task, $user, false);
    }

    private function singleAssignment(Request $request, string $workspace, string $task, string $user, bool $add): TaskResource
    {
        $this->change($request, $workspace, $task, [], 'manage', function (Task $record, User $actor) use ($user, $add): string {
            $current = $this->tasks->assigneeIds($record);
            $ids = $add ? [...$current, $user] : array_values(array_diff($current, [$user]));
            $this->tasks->save($record, $actor, ['assigneeIds' => $ids]);

            return (string) $record->id;
        });

        return $this->authorizedResponse($request, $workspace, $task, 'manage');
    }

    public function eligible(TaskRequest $request, string $workspace, string $project)
    {
        $scope = $this->workspaces->resolve($request->user('web'), $workspace);
        Gate::forUser($request->user('web'))->authorize('manage', $scope);

        return $this->tasks->eligible($scope->projects()->findOrFail($project))->orderBy('id')->paginate(20)
            ->through(fn ($user) => ['id' => (string) $user->id, 'name' => $user->name, 'role' => $user->global_role]);
    }

    public function assignees(Request $request, string $workspace, string $task)
    {
        $record = $this->visibleTask($request, $workspace, $task);
        Gate::forUser($request->user('web'))->authorize('manage', $record);

        return ['data' => TaskResource::make($record)->toArray($request)['assignees']];
    }

    public function activities(TaskRequest $request, string $workspace, string $task)
    {
        return $this->visibleTask($request, $workspace, $task)->activities()->latest('occurred_at')->latest('id')->paginate(20)
            ->through(fn ($event) => [
                'id' => (string) $event->id, 'actorId' => (string) $event->actor_user_id,
                'type' => $event->event_type, 'changes' => $event->changes, 'createdAt' => $event->occurred_at->toISOString(),
            ]);
    }

    public function destroy(Request $request, string $workspace, string $task)
    {
        $this->change($request, $workspace, $task, [], 'manage', function (Task $record): null {
            $this->tasks->delete($record);

            return null;
        }, 204);
        Gate::forUser($request->user('web'))->authorize('manage', $this->workspaces->resolve($request->user('web'), $workspace));

        return response()->noContent();
    }

    private function saveChange(Request $request, string $workspace, string $task, array $input, string $ability = 'manage'): TaskResource
    {
        $this->change($request, $workspace, $task, $input, $ability,
            fn (Task $record, User $actor) => (string) $this->tasks->save($record, $actor, $input)->id);

        return $this->authorizedResponse($request, $workspace, $task, $ability);
    }

    private function change(Request $request, string $workspace, string $task, array $input, string $ability, Closure $operation, int $status = 200): void
    {
        $version = VersionPrecondition::read($request);
        $this->mutations->run($request, [...$input, 'version' => $version], function (User $actor) use ($workspace, $task, $version, $ability, $operation) {
            $scope = $this->workspaces->locked($actor, $workspace);
            $record = $this->tasks->visible($scope, $actor)->lockForUpdate()->findOrFail($task);
            Gate::forUser($actor)->authorize($ability, $record);
            VersionPrecondition::check((int) $record->version, $version);

            return $operation($record, $actor);
        }, $status);
    }

    private function authorizedResponse(Request $request, string $workspace, string $task, string $ability): TaskResource
    {
        $record = $this->visibleTask($request, $workspace, $task);
        Gate::forUser($request->user('web'))->authorize($ability, $record);

        return TaskResource::make($record);
    }

    private function visibleTask(Request $request, string $workspace, string $task): Task
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);

        return $this->withDetails($this->tasks->visible($scope, $actor))->findOrFail($task);
    }

    private function withDetails(Builder $query): Builder
    {
        return $query->with(['project:id,workspace_id,name', 'assignments' => fn ($rows) => $rows->orderBy('id'), 'assignments.user:id,name,global_role']);
    }

    private function normalize(array $input): array
    {
        if (isset($input['assigneeIds'])) {
            $input['assigneeIds'] = array_values(array_unique($input['assigneeIds'], SORT_STRING));
            sort($input['assigneeIds'], SORT_STRING);
        }

        return $input;
    }
}
