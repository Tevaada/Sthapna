<?php

namespace App\Services;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;

class TaskDeadlines
{
    public function __construct()
    {
        $today = Carbon::today(config('academic.timezone'));
        $this->today = $today->toDateString();
        $this->soon = $today->addDays(3)->toDateString();
    }

    public readonly string $today;

    private readonly string $soon;

    public function state(string $status, ?string $due): string
    {
        return match (true) {
            $status === 'completed' => 'completed',
            $due === null => 'no_deadline',
            $due < $this->today => 'overdue',
            $due === $this->today => 'due_today',
            $due <= $this->soon => 'due_soon',
            default => 'upcoming',
        };
    }

    public function filter(Builder $query, string $state): Builder
    {
        if ($state === 'completed') {
            return $query->where('status', 'completed');
        }
        $query->where('status', '!=', 'completed');

        return match ($state) {
            'no_deadline' => $query->whereNull('due_date'),
            'overdue' => $query->where('due_date', '<', $this->today),
            'due_today' => $query->where('due_date', $this->today),
            'due_soon' => $query->where('due_date', '>', $this->today)->where('due_date', '<=', $this->soon),
            'upcoming' => $query->where('due_date', '>', $this->soon),
        };
    }
}
