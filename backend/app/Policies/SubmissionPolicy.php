<?php

namespace App\Policies;

use App\Models\Submission;
use App\Models\Task;
use App\Models\User;

class SubmissionPolicy
{
    public function submit(User $user, Task $task): bool
    {
        $policy = app(TaskPolicy::class);

        return ! $policy->manage($user, $task) && $policy->view($user, $task);
    }

    public function view(User $user, Submission $submission): bool
    {
        return app(TaskPolicy::class)->manage($user, $submission->task)
            || ((string) $submission->submitted_by_user_id === (string) $user->id
                && $this->submit($user, $submission->task));
    }

    public function review(User $user, Submission $submission): bool
    {
        return app(TaskPolicy::class)->manage($user, $submission->task)
            && (string) $submission->submitted_by_user_id !== (string) $user->id;
    }
}
