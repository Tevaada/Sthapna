<?php

namespace App\Services;

use App\Models\Workspace;
use App\Models\WorkspaceInvitation;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;

class WorkspaceInvitations
{
    public function digest(string $code): string
    {
        return hash_hmac('sha256', $code, config('app.key'), true);
    }

    public function rotate(Workspace $workspace, ?string $expiresAt): void
    {
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        do {
            $code = '';
            for ($i = 0; $i < 8; $i++) {
                $code .= $alphabet[random_int(0, 35)];
            }
            $digest = $this->digest($code);
        } while (WorkspaceInvitation::where('code_lookup', $digest)->exists());

        $token = bin2hex(random_bytes(32));
        $invitation = $workspace->invitation()->firstOrNew();
        $invitation->forceFill([
            'workspace_id' => $workspace->id, 'code_lookup' => $digest,
            'encrypted_code' => Crypt::encryptString($code), 'created_at' => now(),
            'expires_at' => $expiresAt === null ? null : Carbon::parse($expiresAt)->utc(), 'revoked_at' => null,
            'link_lookup' => $this->digest($token), 'encrypted_link' => Crypt::encryptString($token),
        ])->save();
    }

    public function revoke(Workspace $workspace): void
    {
        $invitation = $workspace->invitation()->firstOrFail();
        if ($invitation->revoked_at === null) {
            $invitation->forceFill(['revoked_at' => now()])->save();
        }
    }

    public function valid(?WorkspaceInvitation $invitation): bool
    {
        return $invitation !== null && $invitation->revoked_at === null
            && ($invitation->expires_at === null || $invitation->expires_at->isFuture());
    }
}
