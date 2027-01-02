<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationRead extends Model
{
    public $timestamps = false;

    protected $primaryKey = null;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected $hidden = ['notice_key'];

    protected function casts(): array
    {
        return [
            'read_at' => 'immutable_datetime',
        ];
    }

    // The receipt is identified by all three columns, never by a partial key.
    protected function setKeysForSaveQuery($query)
    {
        return $this->setKeysForSelectQuery($query);
    }

    protected function setKeysForSelectQuery($query)
    {
        foreach (['user_id', 'workspace_id', 'notice_key'] as $column) {
            $value = $this->getRawOriginal($column) ?? $this->getAttribute($column);
            if ($value === null) {
                throw new \LogicException('Notification read requires its full composite key.');
            }

            $query->where($column, $value);
        }

        return $query;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
