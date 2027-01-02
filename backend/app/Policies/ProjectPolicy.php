<?php

namespace App\Policies;

use App\Models\Project;
use App\Models\User;

class ProjectPolicy
{
    public function view(User $user, Project $project): bool
    {
        return app(WorkspacePolicy::class)->view($user, $project->workspace)
            && ($this->manage($user, $project) || $project->memberships()->where('user_id', $user->id)->exists());
    }

    public function manage(User $user, Project $project): bool
    {
        return app(WorkspacePolicy::class)->manage($user, $project->workspace);
    }
}
