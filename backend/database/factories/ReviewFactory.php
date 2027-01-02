<?php

namespace Database\Factories;

use App\Models\Review;
use App\Models\Submission;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Review> */
class ReviewFactory extends Factory
{
    public function definition(): array
    {
        return [
            'submission_id' => Submission::factory(),
            'reviewed_by_user_id' => fn (array $attributes) => Submission::findOrFail($attributes['submission_id'])->task->project->workspace->owner_user_id,
            'decision' => 'approved',
            'feedback' => '',
        ];
    }

    public function revisionRequired(): static
    {
        return $this->state([
            'decision' => 'revision_required',
            'feedback' => 'Please revise the synthetic submission.',
        ]);
    }
}
