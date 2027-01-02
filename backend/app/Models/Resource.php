<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Resource extends Model
{
    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected $fillable = ['title', 'category'];

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_user_id');
    }

    public function file(): BelongsTo
    {
        return $this->belongsTo(File::class);
    }
}
