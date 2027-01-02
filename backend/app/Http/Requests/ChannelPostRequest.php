<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ChannelPostRequest extends FormRequest
{
    public function rules(): array
    {
        $announcement = $this->route('channel') === 'announcements';
        $creating = $this->isMethod('POST');

        if ($this->isMethod('GET')) {
            return ['q' => ['nullable', 'string', 'max:100'], 'cursor' => ['sometimes', 'string', 'max:512']];
        }

        return [
            'body' => [$creating ? 'required' : 'sometimes', 'required', 'string', 'max:2000'],
            'title' => $announcement
                ? [$creating ? 'required' : 'sometimes', 'required', 'string', 'max:100']
                : ['missing'],
            'pinned' => $announcement ? ['sometimes', 'boolean'] : ['missing'],
            'replyTo' => $creating && ! $announcement
                ? ['nullable', 'string', 'regex:/\A[1-9][0-9]{0,19}\z/']
                : ['missing'],
        ];
    }
}
