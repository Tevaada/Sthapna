<?php

namespace App\Services;

use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceInvitation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class WorkspaceService
{
    public function __construct(private WorkspaceInvitations $invitations) {}

    public function visible(User $user): Builder
    {
        return Workspace::query()->whereHas('memberships', fn ($query) => $query->where('user_id', $user->id));
    }

    public function resolve(User $user, string $id): Workspace
    {
        return $this->visible($user)->findOrFail($id);
    }

    public function counts(Builder $query, User $user): Builder
    {
        return $query->withCount(['memberships', 'projects' => fn ($projects) => $projects->where(
            fn ($scope) => $scope->whereHas('workspace', fn ($workspace) => $workspace->where('owner_user_id', $user->id)
                ->whereHas('owner', fn ($owner) => $owner->where('global_role', 'teacher')))
                ->orWhereHas('memberships', fn ($members) => $members->where('user_id', $user->id))
        )]);
    }

    public function locked(User $user, string $id): Workspace
    {
        $workspace = Workspace::whereKey($id)->lockForUpdate()->firstOrFail();
        abort_unless(Gate::forUser($user)->allows('view', $workspace), 404);

        return $workspace;
    }

    public function create(User $user, array $values): Workspace
    {
        Gate::forUser($user)->authorize('create', Workspace::class);
        $workspace = new Workspace($values);
        $workspace->forceFill(['owner_user_id' => $user->id, 'visibility' => $values['visibility'] ?? 'private'])->save();
        $workspace->memberships()->forceCreate(['user_id' => $user->id]);
        $workspace->channels()->forceCreateMany(array_map(fn ($key) => ['channel_key' => $key], [
            'announcements', 'general', 'questions-and-help',
        ]));
        $this->invitations->rotate($workspace, null);

        return $workspace;
    }

    public function invitationWorkspace(string $credential, string $method, bool $lock = false): Workspace
    {
        $column = $method === 'link' ? 'link_lookup' : 'code_lookup';
        $digest = $this->invitations->digest($credential);
        $workspaceId = WorkspaceInvitation::where($column, $digest)->value('workspace_id');
        $workspace = $workspaceId ? Workspace::whereKey($workspaceId)->when($lock, fn ($q) => $q->lockForUpdate())->first() : null;
        $invite = $workspace?->invitation()->when($lock, fn ($q) => $q->lockForUpdate())->first();
        if (! $this->invitations->valid($invite) || ! is_string($invite->$column) || ! hash_equals($invite->$column, $digest)) {
            throw ValidationException::withMessages(['invitation' => 'The invitation is invalid or unavailable.']);
        }

        return $workspace;
    }

    public function join(User $user, string $credential, string $method = 'code'): Workspace
    {
        $workspace = $this->invitationWorkspace($credential, $method, lock: true);
        abort_if($workspace->memberships()->where('user_id', $user->id)->lockForUpdate()->first() !== null, 409, 'Already a workspace member.');
        $pending = $workspace->joinRequests()->where('applicant_user_id', $user->id)->where('status', 'pending')->lockForUpdate()->first();
        if ($workspace->visibility === 'private') {
            if (! $pending) {
                $workspace->joinRequests()->forceCreate(['applicant_user_id' => $user->id, 'method' => $method]);
            }
        } else {
            $this->admit($workspace, $user, $user);
        }

        return $workspace;
    }

    public function admit(Workspace $workspace, User $candidate, User $actor): void
    {
        abort_if($candidate->disabled_at !== null, 422, 'The account is unavailable.');
        if (! $workspace->memberships()->where('user_id', $candidate->id)->lockForUpdate()->first()) {
            $workspace->memberships()->forceCreate(['user_id' => $candidate->id]);
            $workspace->increment('version');
        }
        $workspace->joinRequests()->where('applicant_user_id', $candidate->id)->where('status', 'pending')
            ->update(['status' => 'approved', 'decided_by_user_id' => $actor->id, 'decided_at' => now()]);
    }

    public function manage(User $user, Workspace $workspace, int $version): void
    {
        Gate::forUser($user)->authorize('manage', $workspace);
        $this->checkVersion($workspace, $version);
    }

    public function checkVersion(Workspace $workspace, int $version): void
    {
        abort_unless((int) $workspace->version === $version, 412, 'The workspace version has changed.');
    }

    public function removeMember(Workspace $workspace, string $membership, User $actor, bool $voluntary): void
    {
        if (! $voluntary) {
            Gate::forUser($actor)->authorize('administer', $workspace);
        }
        $query = $workspace->memberships();
        $member = ($voluntary ? $query->where('user_id', $actor->id) : $query->whereKey($membership))->firstOrFail();
        abort_if((string) $member->user_id === (string) $workspace->owner_user_id, 409, 'The workspace owner cannot leave or be removed.');
        if (! $voluntary && $member->designation === 'administrator') {
            Gate::forUser($actor)->authorize('manage', $workspace);
        }

        $projects = $workspace->projects()->select('id');
        $assignments = DB::table('task_assignments')->whereIn('project_id', $projects)->where('user_id', $member->user_id);
        $this->removeAssignments($assignments, $actor);
        DB::table('project_memberships')->where('workspace_id', $workspace->id)->where('user_id', $member->user_id)->delete();
        $member->delete();
        $workspace->increment('version');
    }

    public function removeAssignments(\Illuminate\Database\Query\Builder $assignments, User $actor): void
    {
        foreach ($assignments->get() as $assignment) {
            DB::table('task_activities')->insert([
                'task_id' => $assignment->task_id, 'actor_user_id' => $actor->id,
                'event_type' => 'task.assignee_removed',
                'changes' => json_encode([['field' => 'assigneeId', 'previousValue' => (string) $assignment->user_id, 'newValue' => null]], JSON_THROW_ON_ERROR),
            ]);
            DB::table('tasks')->where('id', $assignment->task_id)->increment('version', 1, ['updated_at' => now()]);
        }
        $assignments->delete();
    }

    public function taskAttachmentFiles(\Illuminate\Database\Query\Builder $tasks): \Illuminate\Database\Query\Builder
    {
        $submissions = DB::table('submissions')->whereIn('task_id', $tasks)->select('id');

        return DB::table('submission_attachments')->whereIn('submission_id', $submissions)->select('file_id');
    }

    public function retire(Workspace $workspace): void
    {
        $projects = $workspace->projects()->select('id');
        $tasks = DB::table('tasks')->whereIn('project_id', $projects);
        $attachmentFiles = $this->taskAttachmentFiles((clone $tasks)->select('id'));
        $resourceFiles = $workspace->resources()->whereNotNull('file_id')->select('file_id');
        DB::table('files')->whereIn('id', $attachmentFiles)->orWhereIn('id', $resourceFiles)
            ->update(['state' => 'purge_pending', 'cleanup_after' => now(), 'updated_at' => now()]);

        DB::table('channel_posts')->whereIn('channel_id', $workspace->channels()->select('id'))
            ->update(['reply_to_post_id' => null]);
        $tasks->delete();
        $workspace->projects()->delete();
        $workspace->delete();
    }
}
