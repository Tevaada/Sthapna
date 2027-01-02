<?php

namespace App\Http\Resources;

use App\Services\WorkspaceInvitations;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Crypt;

class WorkspaceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $owner = $request->user('web')->can('manage', $this->resource);
        $administrator = ! $owner && $request->user('web')->can('administer', $this->resource);
        $invitation = ($owner || $administrator) ? $this->invitation : null;

        return [
            'id' => (string) $this->id, 'name' => $this->name,
            'description' => $this->description, 'version' => (int) $this->version,
            'createdAt' => $this->created_at->toISOString(), 'updatedAt' => $this->updated_at->toISOString(),
            'visibility' => $this->visibility,
            'membershipRole' => $owner ? 'owner' : ($administrator ? 'administrator' : 'member'),
            'canManage' => $owner, 'canAdminister' => $owner || $administrator,
            'memberCount' => $this->memberships_count, 'projectCount' => $this->projects_count,
            ...($owner || $administrator ? [
                'inviteCode' => app(WorkspaceInvitations::class)->valid($invitation) ? Crypt::decryptString($invitation->encrypted_code) : null,
                'inviteExpiresAt' => $invitation?->expires_at?->toISOString(),
                'inviteRevokedAt' => $invitation?->revoked_at?->toISOString(),
                'inviteLinkToken' => app(WorkspaceInvitations::class)->valid($invitation) && $invitation->encrypted_link !== null
                    ? Crypt::decryptString($invitation->encrypted_link) : null,
            ] : []),
        ];
    }
}
