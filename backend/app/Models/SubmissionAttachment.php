<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubmissionAttachment extends Model
{
    public $timestamps = false;

    protected $dateFormat = 'Y-m-d H:i:s.u';

    public function submission(): BelongsTo
    {
        return $this->belongsTo(Submission::class);
    }

    public function file(): BelongsTo
    {
        return $this->belongsTo(File::class);
    }
}
