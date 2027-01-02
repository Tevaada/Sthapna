<?php

namespace App\Services;

use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TaskService
{
    public function visible(Workspace $workspace, User $actor): Builder
    {
        $projects = app(ProjectService::class)->visible($workspace, $actor)->select('projects.id');
        $query = Task::whereIn('project_id', $projects);
        if (! $actor->can('manage', $workspace)) {
            $query->whereHas('assignments', fn ($rows) => $rows->where('user_id', $actor->id));
        }

        return $query;
    }

    public function eligible(Project $project): Builder
    {
        return User::whereNull('disabled_at')->where('id', '!=', $project->workspace->owner_user_id)
            ->whereIn('id', $project->memberships()->select('user_id'));
    }

    public function save(Task $task, User $actor, array $input): Task
    {
        $assignees = $input['assigneeIds'] ?? null;
        unset($input['assigneeIds'], $input['projectId']);
        $fields = ['startDate' => 'start_date', 'dueDate' => 'due_date'];
        foreach ($input as $key => $value) {
            $task->{$fields[$key] ?? $key} = $key === 'description' ? ($value ?? '') : $value;
        }
        if ($task->start_date && $task->due_date && $task->due_date->lt($task->start_date)) {
            throw ValidationException::withMessages(['dueDate' => 'The due date must be on or after the start date.']);
        }
        $new = ! $task->exists;
        $changes = $new ? [] : $this->changes($task, array_flip($fields));
        $task->save();
        if ($new) {
            $this->activity($task, $actor, 'task.created', []);
        }
        foreach ($changes as $event => $values) {
            $this->activity($task, $actor, $event, $values);
        }
        $changedAssignments = $assignees !== null && $this->setAssignees($task, $actor, $assignees);
        if (! $new && ($changes !== [] || $changedAssignments)) {
            $task->increment('version');
        }

        return $task;
    }

    public function assigneeIds(Task $task): array
    {
        return $task->assignments()->pluck('user_id')->map(fn ($id) => (string) $id)->all();
    }

    private function setAssignees(Task $task, User $actor, array $requested): bool
    {
        $requested = array_values(array_unique($requested, SORT_STRING));
        $existing = $this->assigneeIds($task);
        $added = array_values(array_diff($requested, $existing));
        $removed = array_values(array_diff($existing, $requested));
        if ($added !== [] && $this->eligible($task->project)->whereIn('id', $added)->orderBy('id')->lockForUpdate()->get(['id'])->count() !== count($added)) {
            throw ValidationException::withMessages(['assigneeIds' => 'Assignees must be active project members.']);
        }

        foreach ($removed as $id) {
            $task->assignments()->where('user_id', $id)->delete();
            $this->activity($task, $actor, 'task.assignee_removed', [$this->change('assigneeId', $id, null)]);
        }
        foreach ($added as $id) {
            $task->assignments()->forceCreate(['project_id' => $task->project_id, 'user_id' => $id, 'assigned_by_user_id' => $actor->id]);
            $this->activity($task, $actor, 'task.assignee_added', [$this->change('assigneeId', null, $id)]);
        }

        return $added !== [] || $removed !== [];
    }

    private function changes(Task $task, array $fields): array
    {
        $events = [];
        foreach (['title', 'description', 'start_date', 'due_date', 'priority', 'status'] as $column) {
            if (! $task->isDirty($column)) {
                continue;
            }
            $event = match ($column) {
                'status' => 'task.status_changed',
                'priority' => 'task.priority_changed',
                'due_date' => 'task.deadline_changed',
                default => 'task.updated',
            };
            $before = $task->getOriginal($column);
            $after = $task->$column;
            if (isset($fields[$column])) {
                $before = $before?->format('Y-m-d');
                $after = $after?->format('Y-m-d');
            }
            $events[$event][] = $this->change($fields[$column] ?? $column, $before, $after);
        }

        return $events;
    }

    private function change(string $field, ?string $before, ?string $after): array
    {
        return ['field' => $field, 'previousValue' => $before, 'newValue' => $after];
    }

    private function activity(Task $task, User $actor, string $type, array $changes): void
    {
        $task->activities()->forceCreate(['actor_user_id' => $actor->id, 'event_type' => $type, 'changes' => $changes]);
    }

    public function delete(Task $task): void
    {
        DB::table('files')->whereIn('id', app(WorkspaceService::class)->taskAttachmentFiles(Task::whereKey($task->id)->select('id')->toBase()))
            ->update(['state' => 'purge_pending', 'cleanup_after' => now(), 'updated_at' => now()]);
        $task->delete();
    }
}
