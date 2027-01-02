<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class WorkspaceRequest extends FormRequest
{
    public function rules(): array
    {
        return match ($this->route()->getName()) {
            'workspaces.index', 'workspaces.members' => [
                'q' => ['sometimes', 'nullable', 'string', 'max:100'],
                'page' => ['sometimes', 'integer', 'min:1', 'max:10000'],
            ],
            'workspaces.join' => ['inviteCode' => ['required', 'string', 'regex:/\A[A-Za-z0-9]{8}\z/']],
            'workspaces.rotate' => ['expiresAt' => ['nullable', 'date_format:Y-m-d\TH:i:sP', 'after:now']],
            'workspaces.store', 'workspaces.update' => [
                'name' => [$this->isMethod('PATCH') ? 'sometimes' : 'required', 'required', 'string', 'min:3', 'max:60'],
                'description' => ['sometimes', 'nullable', 'string', 'max:300'],
                'visibility' => ['sometimes', 'in:private,public'],
            ],
            default => [],
        };
    }
}
