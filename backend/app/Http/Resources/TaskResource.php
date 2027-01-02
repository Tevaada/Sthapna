<?php

namespace App\Http\Resources;

use App\Services\TaskDeadlines;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $due = $this->due_date?->format('Y-m-d');

        return [
            'id' => (string) $this->id,
            'workspaceId' => (string) $this->project->workspace_id,
            'projectId' => (string) $this->project_id,
            'projectName' => $this->project->name,
            'title' => $this->title, 'description' => $this->description,
            'status' => $this->status, 'priority' => $this->priority, 'version' => (int) $this->version,
            'startDate' => $this->start_date?->format('Y-m-d'), 'dueDate' => $due,
            'deadlineState' => app(TaskDeadlines::class)->state($this->status, $due),
            'assigneeIds' => $this->assignments->map(fn ($row) => (string) $row->user_id)->all(),
            'assignees' => $this->assignments->map(fn ($row) => [
                'id' => (string) $row->user_id, 'name' => $row->user->name, 'role' => $row->user->global_role,
            ])->all(),
            'createdAt' => $this->created_at->toISOString(), 'updatedAt' => $this->updated_at->toISOString(),
        ];
    }
}
