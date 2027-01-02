<?php

use App\Models\File;
use App\Services\PrivateEvidence;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('evidence:prune', function (PrivateEvidence $evidence): int {
    $failed = 0;
    foreach (File::whereIn('state', ['staged', 'purge_pending'])->where('cleanup_after', '<=', now())
        ->where('storage_key', 'like', 'evidence/%')->orderBy('id')->limit(100)->pluck('id') as $id) {
        try {
            $evidence->discard($id, expiredOnly: true);
        } catch (Throwable) {
            $failed++;
        }
    }
    if ($failed) {
        $this->error("Evidence cleanup will retry {$failed} record(s).");
    }

    return $failed ? 1 : 0;
})->purpose('Prune expired private evidence and detached files');

Schedule::command('evidence:prune')->hourly()->withoutOverlapping();
