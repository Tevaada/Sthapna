<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class File extends Model
{
    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected $hidden = ['storage_key', 'sha256'];

    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
            'cleanup_after' => 'immutable_datetime',
        ];
    }

    public function attachment(): HasOne
    {
        return $this->hasOne(SubmissionAttachment::class);
    }

    public function resource(): HasOne
    {
        return $this->hasOne(Resource::class);
    }
}
