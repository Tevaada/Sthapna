<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class AcademicRequest extends FormRequest
{
    public function rules(): array
    {
        $page = ['page' => ['sometimes', 'integer', 'min:1', 'max:10000']];

        return match ($this->route()->getName()) {
            'academic.submit' => [
                'notes' => ['nullable', 'string', 'max:2000'],
                'links' => ['sometimes', 'array', 'list', 'max:5'],
                'links.*' => ['bail', 'required', 'string', 'max:2048', 'url:http,https', 'distinct:strict', function ($field, $value, $fail): void {
                    $parts = parse_url($value);
                    if (! $parts || empty($parts['host']) || isset($parts['user']) || isset($parts['pass'])) {
                        $fail('Use an HTTP or HTTPS link without credentials.');
                    }
                }],
                'attachments' => ['sometimes', 'array', 'list', 'max:5'],
                'attachments.*' => ['required', 'file', 'max:10240'],
            ],
            'academic.review' => [
                'decision' => ['required', 'in:approved,revision_required'],
                'feedback' => ['required_if:decision,revision_required', 'nullable', 'string', 'max:2000'],
            ],
            'academic.assignments', 'academic.queue' => [
                ...$page,
                'q' => ['nullable', 'string', 'max:100'],
                'project' => ['sometimes', 'string', 'regex:/\A[1-9][0-9]{0,19}\z/'],
                'category' => ['sometimes', $this->routeIs('academic.queue')
                    ? 'in:pending,approved,revision'
                    : 'in:upcoming,overdue,pending,revision,completed'],
            ],
            default => $page,
        };
    }

    public function after(): array
    {
        if (! $this->routeIs('academic.submit')) {
            return [];
        }

        return [function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }
            $files = $this->file('attachments', []);
            if (($this->input('notes') ?? '') === '' && ! $this->input('links') && $files === []) {
                $validator->errors()->add('content', 'Provide notes, a link or an attachment.');
            }
            if (array_sum(array_map(fn ($file) => $file->getSize(), $files)) > 25 * 1024 * 1024) {
                $validator->errors()->add('attachments', 'Total attachment size cannot exceed 25 MiB.');
            }
        }];
    }
}
