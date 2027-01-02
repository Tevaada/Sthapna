<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceJoinRequest;
use App\Services\WorkspaceMutation;
use App\Services\WorkspaceService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

class WorkspaceAccessController
{
    public function __construct(private WorkspaceService $workspaces, private WorkspaceMutation $mutations) {}

    public function discover(Request $request)
    {
        $filters = $request->validate(['q' => ['nullable', 'string', 'max:100'], 'page' => ['sometimes', 'integer', 'min:1', 'max:10000']]);

        return Workspace::where('visibility', 'public')
            ->when(isset($filters['q']), fn ($query) => $query->whereRaw('LOCATE(?, name) > 0', [$filters['q']]))
            ->orderBy('id')->paginate(20)->withQueryString()->through($this->previewData(...));
    }

    public function preview(Request $request)
    {
        [$credential, $method] = $this->credential($request);

        return ['data' => $this->previewData($this->workspaces->invitationWorkspace($credential, $method))];
    }

    public function join(Request $request)
    {
        [$credential, $method] = $this->credential($request);
        $id = $this->mutations->run($request, compact('credential', 'method'), fn ($actor) => (string) $this->workspaces->join($actor, $credential, $method)->id, 201);
        $user = $request->user('web');
        if ($this->workspaces->visible($user)->whereKey($id)->exists()) {
            return app(WorkspaceController::class)->show($request, $id)->response()->setStatusCode(201);
        }
        $join = WorkspaceJoinRequest::where('workspace_id', $id)->where('applicant_user_id', $user->id)->latest('id')->firstOrFail();

        return response()->json(['data' => $this->requestData($join)], 202);
    }

    public function joinPublic(Request $request, string $workspace)
    {
        $this->mutations->run($request, [], function (User $actor) use ($workspace): string {
            $model = Workspace::where('visibility', 'public')->lockForUpdate()->findOrFail($workspace);
            abort_if($model->memberships()->where('user_id', $actor->id)->exists(), 409, 'Already a workspace member.');
            $this->workspaces->admit($model, $actor, $actor);

            return $workspace;
        }, 201);

        return app(WorkspaceController::class)->show($request, $workspace)->response()->setStatusCode(201);
    }

    public function mine(Request $request)
    {
        return WorkspaceJoinRequest::where('applicant_user_id', $request->user('web')->id)
            ->latest('id')->paginate(20)->through($this->requestData(...));
    }

    public function requests(Request $request, string $workspace)
    {
        $model = $this->authorized($request, $workspace);

        return $model->joinRequests()->with('applicant:id,name,global_role')->latest('id')->paginate(20)
            ->through(fn (WorkspaceJoinRequest $join) => [...$this->requestData($join), 'applicant' => $this->accountData($join->applicant)]);
    }

    public function cancel(Request $request, string $joinRequest)
    {
        $this->mutations->run($request, [], function (User $actor) use ($joinRequest): null {
            $scope = WorkspaceJoinRequest::where('applicant_user_id', $actor->id)->findOrFail($joinRequest);
            $workspace = Workspace::lockForUpdate()->findOrFail($scope->workspace_id);
            $join = $workspace->joinRequests()->lockForUpdate()->findOrFail($joinRequest);
            $this->decide($join, $actor, 'cancelled');

            return null;
        }, 204);

        return response()->noContent();
    }

    public function decision(Request $request, string $workspace, string $joinRequest)
    {
        $decision = $request->validate(['status' => ['required', 'in:approved,rejected']])['status'];
        $this->mutations->run($request, ['status' => $decision], function (User $actor) use ($workspace, $joinRequest, $decision): null {
            $model = $this->workspaces->locked($actor, $workspace);
            Gate::forUser($actor)->authorize('administer', $model);
            $join = $model->joinRequests()->lockForUpdate()->findOrFail($joinRequest);
            abort_unless($join->status === 'pending', 409, 'The join request has already been resolved.');
            if ($decision === 'approved') {
                $applicant = User::lockForUpdate()->findOrFail($join->applicant_user_id);
                $this->workspaces->admit($model, $applicant, $actor);
            } else {
                $this->decide($join, $actor, $decision);
            }

            return null;
        }, 204);
        $this->authorized($request, $workspace);

        return response()->noContent();
    }

    public function lookup(Request $request, string $workspace)
    {
        $model = $this->authorized($request, $workspace);
        $email = $request->validate(['email' => ['required', 'string', 'email:rfc', 'max:254']])['email'];
        $account = User::where('email', Str::lower(trim($email)))->whereNull('disabled_at')
            ->whereNotIn('id', $model->memberships()->select('user_id'))->first();

        return ['data' => $account ? $this->accountData($account) : null];
    }

    public function add(Request $request, string $workspace)
    {
        $ids = $request->validate([
            'userIds' => ['required', 'array', 'list', 'min:1', 'max:20'],
            'userIds.*' => ['required', 'string', 'distinct:strict', 'regex:/\A[1-9][0-9]{0,19}\z/'],
        ])['userIds'];
        sort($ids, SORT_STRING);
        $this->mutations->run($request, ['userIds' => $ids], function (User $actor) use ($workspace, $ids): null {
            $model = $this->workspaces->locked($actor, $workspace);
            Gate::forUser($actor)->authorize('administer', $model);
            $accounts = User::whereIn('id', $ids)->whereNull('disabled_at')->orderBy('id')->lockForUpdate()->get();
            abort_unless($accounts->count() === count($ids), 422, 'One or more accounts are unavailable.');
            foreach ($accounts as $candidate) {
                $this->workspaces->admit($model, $candidate, $actor);
            }

            return null;
        }, 204);
        $this->authorized($request, $workspace);

        return response()->noContent();
    }

    public function designate(Request $request, string $workspace, string $membership)
    {
        $designation = $request->validate(['designation' => ['required', 'in:member,administrator']])['designation'];
        $this->mutations->run($request, ['designation' => $designation], function (User $actor) use ($workspace, $membership, $designation): null {
            $model = $this->workspaces->locked($actor, $workspace);
            Gate::forUser($actor)->authorize('manage', $model);
            $member = $model->memberships()->findOrFail($membership);
            abort_if((string) $member->user_id === (string) $model->owner_user_id, 409, 'Ownership is independent of designation.');
            $member->forceFill(['designation' => $designation]);
            if ($member->isDirty()) {
                $member->save();
                $model->increment('version');
            }

            return null;
        }, 204);
        Gate::forUser($request->user('web'))->authorize('manage', $this->workspaces->resolve($request->user('web'), $workspace));

        return response()->noContent();
    }

    private function authorized(Request $request, string $workspace): Workspace
    {
        $actor = $request->user('web');
        $model = $this->workspaces->resolve($actor, $workspace);
        Gate::forUser($actor)->authorize('administer', $model);

        return $model;
    }

    private function credential(Request $request): array
    {
        $data = $request->validate([
            'inviteCode' => ['required_without:linkToken', 'prohibits:linkToken', 'string', 'regex:/\A[A-Za-z0-9]{8}\z/'],
            'linkToken' => ['required_without:inviteCode', 'prohibits:inviteCode', 'string', 'regex:/\A[a-f0-9]{64}\z/'],
        ]);

        return isset($data['inviteCode']) ? [strtoupper($data['inviteCode']), 'code'] : [$data['linkToken'], 'link'];
    }

    private function decide(WorkspaceJoinRequest $join, User $actor, string $status): void
    {
        abort_unless($join->status === 'pending', 409, 'The join request has already been resolved.');
        $join->forceFill(['status' => $status, 'decided_by_user_id' => $actor->id, 'decided_at' => now()])->save();
    }

    private function previewData(Workspace $model): array
    {
        return ['id' => (string) $model->id, 'name' => $model->name, 'description' => $model->description, 'visibility' => $model->visibility];
    }

    private function accountData(User $user): array
    {
        return ['id' => (string) $user->id, 'fullName' => $user->name, 'role' => $user->global_role];
    }

    private function requestData(WorkspaceJoinRequest $join): array
    {
        return [
            'id' => (string) $join->id, 'workspaceId' => (string) $join->workspace_id,
            'status' => $join->status, 'method' => $join->method,
            'createdAt' => $join->created_at->toISOString(), 'decidedAt' => $join->decided_at?->toISOString(),
        ];
    }
}
