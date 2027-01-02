<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\ProjectMembership;
use App\Models\Task;
use App\Models\TaskAssignment;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<TaskAssignment> */
class TaskAssignmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'task_id' => Task::factory(),
            'project_id' => fn (array $attributes) => Task::findOrFail($attributes['task_id'])->project_id,
            'user_id' => fn (array $attributes) => ProjectMembership::factory()->create([
                'project_id' => $attributes['project_id'],
            ])->user_id,
            'assigned_by_user_id' => fn (array $attributes) => Project::findOrFail($attributes['project_id'])->workspace->owner_user_id,
        ];
    }
}
