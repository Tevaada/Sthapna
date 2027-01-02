<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProjectRequest;
use App\Http\Requests\VersionPrecondition;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use App\Services\ProjectService;
use App\Services\WorkspaceMutation;
use App\Services\WorkspaceService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ProjectController
{
    public function __construct(
        private WorkspaceService $workspaces,
        private ProjectService $projects,
        private WorkspaceMutation $mutations,
    ) {}

    public function index(ProjectRequest $request, string $workspace)
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);
        $query = $this->projects->summaries($this->projects->visible($scope, $actor));
        if (($search = $request->validated('q')) !== null) {
            $query->whereRaw('LOCATE(?, name) > 0', [$search]);
        }
        if ($status = $request->validated('status')) {
            $query->where('status', $status);
        }

        return ProjectResource::collection($query->orderBy('id')->paginate(20)->withQueryString());
    }

    public function show(Request $request, string $workspace, string $project): ProjectResource
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);

        return ProjectResource::make($this->projects->summaries($this->projects->visible($scope, $actor))->findOrFail($project));
    }

    public function store(ProjectRequest $request, string $workspace)
    {
        $data = $request->validated();
        $id = $this->mutations->run($request, $data, function (User $actor) use ($workspace, $data): string {
            $scope = $this->workspaces->locked($actor, $workspace);
            Gate::forUser($actor)->authorize('manage', $scope);
            $project = new Project;
            $project->workspace()->associate($scope);

            return (string) $this->projects->save($project, $data)->id;
        }, 201);
        $this->authorizeWorkspace($request, $workspace);

        return $this->show($request, $workspace, $id)->response()->setStatusCode(201);
    }

    public function update(ProjectRequest $request, string $workspace, string $project): ProjectResource
    {
        $data = $request->validated();
        abort_if($data === [], 422, 'Provide a project field to update.');
        $this->change($request, $workspace, $project, $data,
            fn (Project $record) => $this->projects->save($record, $data), 200);

        return $this->show($request, $workspace, $project);
    }

    public function destroy(Request $request, string $workspace, string $project)
    {
        $this->change($request, $workspace, $project, [], fn (Project $record) => $this->projects->delete($record));

        return response()->noContent();
    }

    public function members(ProjectRequest $request, string $workspace, string $project)
    {
        $record = $this->authorizeWorkspace($request, $workspace)->projects()->findOrFail($project);

        return $record->memberships()->with('user:id,name,global_role')->orderBy('id')->paginate(20)
            ->through(fn ($member) => [
                'id' => (string) $member->id, 'joinedAt' => $member->joined_at->toISOString(),
                'user' => $this->profile($member->user),
            ]);
    }

    public function eligible(ProjectRequest $request, string $workspace, string $project)
    {
        $scope = $this->authorizeWorkspace($request, $workspace);
        $record = $scope->projects()->findOrFail($project);

        return $this->projects->eligible($scope, $record)->orderBy('id')->paginate(20)->through($this->profile(...));
    }

    public function add(Request $request, string $workspace, string $project, string $user)
    {
        $this->change($request, $workspace, $project, [],
            fn (Project $record, Workspace $scope) => $this->projects->add($scope, $record, $user));

        return response()->noContent();
    }

    public function remove(Request $request, string $workspace, string $project, string $user)
    {
        $this->change($request, $workspace, $project, [],
            fn (Project $record, Workspace $scope, User $actor) => $this->projects->remove($record, $user, $actor));

        return response()->noContent();
    }

    private function change(Request $request, string $workspace, string $project, array $input, Closure $operation, int $status = 204): void
    {
        $version = VersionPrecondition::read($request);
        $this->mutations->run($request, [...$input, 'version' => $version], function (User $actor) use ($workspace, $project, $version, $operation): null {
            $scope = $this->workspaces->locked($actor, $workspace);
            $record = $scope->projects()->lockForUpdate()->findOrFail($project);
            Gate::forUser($actor)->authorize('manage', $record);
            VersionPrecondition::check((int) $record->version, $version);
            $operation($record, $scope, $actor);

            return null;
        }, $status);
        $this->authorizeWorkspace($request, $workspace);
    }

    private function authorizeWorkspace(Request $request, string $workspace): Workspace
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);
        Gate::forUser($actor)->authorize('manage', $scope);

        return $scope;
    }

    private function profile(User $user): array
    {
        return ['id' => (string) $user->id, 'fullName' => $user->name, 'role' => $user->global_role, 'avatar' => null];
    }
}
