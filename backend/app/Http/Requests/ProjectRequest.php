<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ProjectRequest extends FormRequest
{
    public function rules(): array
    {
        return match ($this->route()->getName()) {
            'projects.index' => [
                'q' => ['nullable', 'string', 'max:100'],
                'status' => ['sometimes', 'in:pending,in_progress,completed'],
                'page' => ['sometimes', 'integer', 'min:1', 'max:10000'],
            ],
            'projects.members.index', 'projects.members.eligible' => [
                'page' => ['sometimes', 'integer', 'min:1', 'max:10000'],
            ],
            default => [
                'name' => [$this->isMethod('PATCH') ? 'sometimes' : 'bail', 'required', 'string', 'min:3', 'max:100'],
                'description' => ['sometimes', 'nullable', 'string', 'max:200'],
                'status' => ['sometimes', 'in:pending,in_progress,completed'],
                'startDate' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'after_or_equal:1000-01-01'],
                'dueDate' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'after_or_equal:1000-01-01'],
                'progress' => ['missing'],
                'workspaceId' => ['missing'],
            ],
        };
    }
}
