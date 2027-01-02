<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TaskRequest extends FormRequest
{
    public const STATUSES = ['pending', 'in_progress', 'completed'];

    public const PRIORITIES = ['low', 'medium', 'high'];

    public function rules(): array
    {
        $id = 'regex:/\A[1-9][0-9]{0,19}\z/';
        $status = 'in:'.implode(',', self::STATUSES);
        $priority = 'in:'.implode(',', self::PRIORITIES);
        $assignees = [
            'assigneeIds' => ['present', 'array', 'list'],
            'assigneeIds.*' => ['required', 'string', $id],
        ];

        return match ($this->route()->getName()) {
            'tasks.index' => [
                'q' => ['nullable', 'string', 'max:100'],
                'project' => ['sometimes', 'string', $id],
                'status' => ['sometimes', $status],
                'priority' => ['sometimes', $priority],
                'mine' => ['sometimes', 'boolean'],
                'deadline' => ['sometimes', 'in:overdue,due_today,due_soon,upcoming,no_deadline,completed'],
                'sort' => ['sometimes', 'in:default,newest,oldest,due_date,priority,title_asc,title_desc'],
                'page' => ['sometimes', 'integer', 'min:1', 'max:10000'],
            ],
            'tasks.status' => [
                'status' => ['required', $status],
                'title' => ['missing'], 'description' => ['missing'], 'priority' => ['missing'],
                'startDate' => ['missing'], 'dueDate' => ['missing'], 'projectId' => ['missing'],
                'assigneeIds' => ['missing'],
            ],
            'tasks.assignees.replace' => $assignees,
            'tasks.activities', 'tasks.eligible' => ['page' => ['sometimes', 'integer', 'min:1', 'max:10000']],
            default => [
                'projectId' => $this->isMethod('POST') ? ['required', 'string', $id] : ['missing'],
                'title' => [$this->isMethod('PATCH') ? 'sometimes' : 'bail', 'required', 'string', 'min:3', 'max:100'],
                'description' => ['sometimes', 'nullable', 'string', 'max:500'],
                'status' => ['sometimes', $status],
                'priority' => ['sometimes', $priority],
                'startDate' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'after_or_equal:1000-01-01'],
                'dueDate' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'after_or_equal:1000-01-01'],
                'assigneeIds' => ['sometimes', 'array', 'list'],
                'assigneeIds.*' => $assignees['assigneeIds.*'],
            ],
        };
    }
}
