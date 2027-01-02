<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SubmissionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id, 'taskId' => (string) $this->task_id,
            'author' => ['id' => (string) $this->submitted_by_user_id, 'name' => $this->author->name],
            'attemptNumber' => $this->attempt_number, 'submittedAt' => $this->submitted_at->toISOString(),
            'status' => $this->review?->decision ?? 'submitted',
            'notes' => $this->notes, 'links' => $this->links->pluck('url')->all(),
            'attachments' => $this->attachments->map(fn ($row) => [
                'id' => (string) $row->id, 'name' => $row->file->original_name,
                'size' => $row->file->size_bytes, 'type' => $row->file->media_type,
            ])->all(),
            'review' => $this->review ? [
                'decision' => $this->review->decision, 'feedback' => $this->review->feedback,
                'reviewedAt' => $this->review->reviewed_at->toISOString(), 'reviewerId' => (string) $this->review->reviewed_by_user_id,
            ] : null,
        ];
    }
}
