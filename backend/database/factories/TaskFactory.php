<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\Task;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Task> */
class TaskFactory extends Factory
{
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'created_by_user_id' => fn (array $attributes) => Project::findOrFail($attributes['project_id'])->workspace->owner_user_id,
            'title' => 'Fixture task',
            'description' => '',
            'status' => 'pending',
            'priority' => 'medium',
        ];
    }
}
