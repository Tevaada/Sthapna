<?php

namespace App\Http\Controllers;

use App\Http\Requests\VersionPrecondition;
use App\Http\Requests\WorkspaceRequest;
use App\Http\Resources\WorkspaceResource;
use App\Services\WorkspaceInvitations;
use App\Services\WorkspaceMutation;
use App\Services\WorkspaceService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class WorkspaceController
{
    public function __construct(
        private WorkspaceService $workspaces,
        private WorkspaceInvitations $invitations,
        private WorkspaceMutation $mutations,
    ) {}

    public function index(WorkspaceRequest $request)
    {
        $user = $request->user('web');
        $query = $this->workspaces->counts($this->workspaces->visible($user), $user);
        if ($search = $request->validated('q')) {
            $query->whereRaw('LOCATE(?, name) > 0', [$search]);
        }

        return WorkspaceResource::collection($query->orderBy('id')->paginate(20)->withQueryString());
    }

    public function show(Request $request, string $workspace): WorkspaceResource
    {
        $user = $request->user('web');

        return WorkspaceResource::make($this->workspaces->counts($this->workspaces->visible($user), $user)->findOrFail($workspace));
    }

    public function store(WorkspaceRequest $request)
    {
        $data = $request->validated();
        $data['description'] ??= '';
        $id = $this->mutations->run($request, $data, fn ($user) => (string) $this->workspaces->create($user, $data)->id, 201);

        return $this->show($request, $id)->response()->setStatusCode(201);
    }

    public function update(WorkspaceRequest $request, string $workspace)
    {
        $data = $request->validated();
        if (array_key_exists('description', $data)) {
            $data['description'] ??= '';
        }
        abort_if($data === [], 422, 'Provide a workspace field to update.');

        return $this->change($request, $workspace, $data, function ($model) use ($data): void {
            $model->fill($data);
            if (isset($data['visibility'])) {
                $model->visibility = $data['visibility'];
            }
            if ($model->isDirty()) {
                $model->version++;
                $model->save();
            }
        });
    }

    public function rotate(WorkspaceRequest $request, string $workspace)
    {
        $expiresAt = $request->validated('expiresAt');

        return $this->change($request, $workspace, ['expiresAt' => $expiresAt], function ($model) use ($expiresAt): void {
            $this->invitations->rotate($model, $expiresAt);
            $model->increment('version');
        }, 'administer');
    }

    public function revoke(Request $request, string $workspace)
    {
        return $this->change($request, $workspace, [], function ($model): void {
            $this->invitations->revoke($model);
            $model->increment('version');
        }, 'administer');
    }

    private function change(Request $request, string $id, array $data, callable $operation, string $ability = 'manage'): WorkspaceResource
    {
        $version = $this->version($request);
        $this->mutations->run($request, [...$data, 'version' => $version], function ($user) use ($id, $version, $operation, $ability): string {
            $workspace = $this->workspaces->locked($user, $id);
            Gate::forUser($user)->authorize($ability, $workspace);
            $this->workspaces->checkVersion($workspace, $version);
            $operation($workspace);

            return $id;
        }, 200);
        Gate::forUser($request->user('web'))->authorize($ability, $this->workspaces->resolve($request->user('web'), $id));

        return $this->show($request, $id);
    }

    public function members(WorkspaceRequest $request, string $workspace)
    {
        $model = $this->workspaces->resolve($request->user('web'), $workspace);
        $query = $model->memberships()->with('user:id,name,global_role', 'workspace:id,owner_user_id');
        if ($search = $request->validated('q')) {
            $query->whereHas('user', fn ($users) => $users->whereRaw('LOCATE(?, name) > 0', [$search]));
        }

        return $query->orderBy('id')->paginate(20)->withQueryString()->through(fn ($member) => [
            'id' => (string) $member->id, 'userId' => (string) $member->user_id,
            'role' => $member->user_id == $member->workspace->owner_user_id ? 'owner' : $member->designation,
            'joinedAt' => $member->joined_at->toISOString(),
            'user' => ['fullName' => $member->user->name, 'role' => $member->user->global_role, 'avatar' => null],
        ]);
    }

    public function leave(Request $request, string $workspace)
    {
        return $this->remove($request, $workspace, 'me', true);
    }

    public function removeMember(Request $request, string $workspace, string $membership)
    {
        return $this->remove($request, $workspace, $membership, false);
    }

    private function remove(Request $request, string $workspace, string $membership, bool $voluntary)
    {
        $version = $this->version($request);
        $this->mutations->run($request, ['version' => $version], function ($user) use ($workspace, $membership, $voluntary, $version): null {
            $model = $this->workspaces->locked($user, $workspace);
            if (! $voluntary) {
                Gate::forUser($user)->authorize('administer', $model);
            }
            $this->workspaces->checkVersion($model, $version);
            $this->workspaces->removeMember($model, $membership, $user, $voluntary);

            return null;
        }, 204);

        return response()->noContent();
    }

    public function destroy(Request $request, string $workspace)
    {
        $version = $this->version($request);
        $this->mutations->run($request, ['version' => $version], function ($user) use ($workspace, $version): null {
            $model = $this->workspaces->locked($user, $workspace);
            $this->workspaces->manage($user, $model, $version);
            $this->workspaces->retire($model);

            return null;
        }, 204);

        return response()->noContent();
    }

    private function version(Request $request): int
    {
        return VersionPrecondition::read($request);
    }
}
