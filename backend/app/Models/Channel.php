<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Channel extends Model
{
    public const DEFAULTS = [
        'announcements' => 'Announcements',
        'general' => 'general',
        'questions-and-help' => 'questions-and-help',
    ];

    public $timestamps = false;

    public static function initialize(Workspace $workspace): void
    {
        $existing = $workspace->channels()->pluck('channel_key')->all();
        $missing = array_diff(array_keys(self::DEFAULTS), $existing);
        $workspace->channels()->forceCreateMany(array_map(fn (string $key) => ['channel_key' => $key], $missing));
    }

    protected $dateFormat = 'Y-m-d H:i:s.u';

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function posts(): HasMany
    {
        return $this->hasMany(ChannelPost::class);
    }
}
