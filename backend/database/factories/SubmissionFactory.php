<?php

namespace Database\Factories;

use App\Models\Submission;
use App\Models\Task;
use App\Models\TaskAssignment;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Submission> */
class SubmissionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'task_id' => Task::factory(),
            'submitted_by_user_id' => fn (array $attributes) => TaskAssignment::factory()->create([
                'task_id' => $attributes['task_id'],
            ])->user_id,
            'attempt_number' => 1,
            'notes' => 'Synthetic evidence for the development fixture.',
        ];
    }
}
