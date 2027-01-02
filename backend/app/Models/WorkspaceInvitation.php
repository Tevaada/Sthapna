<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkspaceInvitation extends Model
{
    public $timestamps = false;

    protected $primaryKey = 'workspace_id';

    public $incrementing = false;

    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected $hidden = ['code_lookup', 'encrypted_code', 'link_lookup', 'encrypted_link'];

    protected function casts(): array
    {
        return [
            'created_at' => 'immutable_datetime',
            'expires_at' => 'immutable_datetime',
            'revoked_at' => 'immutable_datetime',
        ];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
