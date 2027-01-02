<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Workspace;

class WorkspacePolicy
{
    public function create(User $user): bool
    {
        return $user->disabled_at === null && $user->global_role === 'teacher';
    }

    public function view(User $user, Workspace $workspace): bool
    {
        return $user->disabled_at === null
            && $workspace->memberships()->where('user_id', $user->getKey())->exists();
    }

    public function manage(User $user, Workspace $workspace): bool
    {
        return $user->global_role === 'teacher'
            && (string) $workspace->owner_user_id === (string) $user->getKey()
            && $this->view($user, $workspace);
    }

    public function administer(User $user, Workspace $workspace): bool
    {
        return $this->manage($user, $workspace)
            || ($user->disabled_at === null && $workspace->memberships()
                ->where('user_id', $user->id)->where('designation', 'administrator')->exists());
    }
}
