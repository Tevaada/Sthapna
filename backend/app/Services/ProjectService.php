<?php

namespace App\Services;

use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProjectService
{
    public function visible(Workspace $workspace, User $user): Builder
    {
        $query = Project::where('workspace_id', $workspace->id)
            ->whereHas('workspace.memberships', fn ($members) => $members->where('user_id', $user->id));
        if (! $user->can('manage', $workspace)) {
            $query->whereHas('memberships', fn ($members) => $members->where('user_id', $user->id));
        }

        return $query;
    }

    public function summaries(Builder $query): Builder
    {
        return $query->withCount([
            'memberships', 'tasks',
            'tasks as completed_count' => fn ($tasks) => $tasks->where('status', 'completed'),
            'tasks as in_progress_count' => fn ($tasks) => $tasks->where('status', 'in_progress'),
        ]);
    }

    public function save(Project $project, array $input): Project
    {
        $columns = ['startDate' => 'start_date', 'dueDate' => 'due_date'];
        foreach ($input as $key => $value) {
            $project->{$columns[$key] ?? $key} = $key === 'description' ? ($value ?? '') : $value;
        }
        if ($project->start_date && $project->due_date && $project->due_date->lt($project->start_date)) {
            throw ValidationException::withMessages(['dueDate' => 'The due date must be on or after the start date.']);
        }
        if ($project->exists && $project->isDirty()) {
            $project->version++;
        }
        $project->save();

        return $project;
    }

    public function eligible(Workspace $workspace, Project $project): Builder
    {
        return User::whereNull('disabled_at')->where('id', '!=', $workspace->owner_user_id)
            ->whereIn('id', $workspace->memberships()->select('user_id'))
            ->whereNotIn('id', $project->memberships()->select('user_id'));
    }

    public function add(Workspace $workspace, Project $project, string $user): void
    {
        if ($project->memberships()->where('user_id', $user)->exists()) {
            return;
        }
        abort_unless($this->eligible($workspace, $project)->whereKey($user)->lockForUpdate()->first(), 404);
        $project->memberships()->forceCreate(['workspace_id' => $workspace->id, 'user_id' => $user]);
        $project->increment('version');
    }

    public function remove(Project $project, string $user, User $actor): void
    {
        $membership = $project->memberships()->where('user_id', $user)->firstOrFail();
        app(WorkspaceService::class)->removeAssignments(
            DB::table('task_assignments')->where('project_id', $project->id)->where('user_id', $user), $actor,
        );
        $membership->delete();
        $project->increment('version');
    }

    public function delete(Project $project): void
    {
        $tasks = DB::table('tasks')->where('project_id', $project->id);
        $files = app(WorkspaceService::class)->taskAttachmentFiles((clone $tasks)->select('id'));
        DB::table('files')->whereIn('id', $files)
            ->update(['state' => 'purge_pending', 'cleanup_after' => now(), 'updated_at' => now()]);
        $tasks->delete();
        $project->delete();
    }
}
