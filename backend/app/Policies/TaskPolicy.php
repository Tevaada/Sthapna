<?php

namespace App\Policies;

use App\Models\Task;
use App\Models\User;

class TaskPolicy
{
    public function manage(User $user, Task $task): bool
    {
        return app(ProjectPolicy::class)->manage($user, $task->project);
    }

    public function view(User $user, Task $task): bool
    {
        return $this->manage($user, $task) || (
            app(ProjectPolicy::class)->view($user, $task->project)
            && $task->assignments()->where('user_id', $user->id)->exists()
        );
    }

    public function updateStatus(User $user, Task $task): bool
    {
        return $this->view($user, $task);
    }
}
