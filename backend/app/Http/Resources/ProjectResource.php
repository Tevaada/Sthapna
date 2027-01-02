<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $total = (int) $this->tasks_count;
        $completed = (int) $this->completed_count;
        $active = (int) $this->in_progress_count;
        $progress = $total ? intdiv($completed * 100, $total) : 0;

        return [
            'id' => (string) $this->id, 'workspaceId' => (string) $this->workspace_id,
            'name' => $this->name, 'description' => $this->description, 'status' => $this->status,
            'startDate' => $this->start_date?->format('Y-m-d'), 'dueDate' => $this->due_date?->format('Y-m-d'),
            'version' => (int) $this->version, 'memberCount' => (int) $this->memberships_count,
            'progress' => $progress,
            'taskSummary' => [
                'total' => $total, 'completed' => $completed, 'inProgress' => $active,
                'pending' => $total - $completed - $active, 'progress' => $progress,
            ],
            'createdAt' => $this->created_at->toISOString(), 'updatedAt' => $this->updated_at->toISOString(),
        ];
    }
}
