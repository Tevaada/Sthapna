<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\ProjectMembership;
use App\Models\WorkspaceMembership;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<ProjectMembership> */
class ProjectMembershipFactory extends Factory
{
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'workspace_id' => fn (array $attributes) => Project::findOrFail($attributes['project_id'])->workspace_id,
            'user_id' => fn (array $attributes) => WorkspaceMembership::factory()->create([
                'workspace_id' => $attributes['workspace_id'],
            ])->user_id,
        ];
    }
}
