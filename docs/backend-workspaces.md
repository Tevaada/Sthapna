# Phase 7.6 workspace API

The approved [workspace access extension](workspace-access-extension.md) adds private-by-default visibility, private join requests, link credentials and delegated administration. Its admission and administrator rules supersede the corresponding original owner-only and immediate-join behavior below.

All paths below are under `/api/v1`. Use an active first-party session and the [CSRF procedure](backend-authentication.md). Writes require an `Idempotency-Key` of up to 128 ASCII letters, digits, dots, underscores, colons or hyphens. Version-sensitive writes additionally require a quoted current workspace version in `If-Match`.

| Method and path | Contract |
| --- | --- |
| GET /workspaces | Member-scoped search using optional `q` and `page`. Returns Laravel pagination and authorized member and project counts. |
| POST /workspaces | Active teachers only. Supply `name` (3–60 characters) and optional `description` (up to 300). Returns 201. Owner membership, invitation and three channels commit together. |
| GET /workspaces/{id} | Returns the workspace to current members. |
| PATCH /workspaces/{id} | Owner edits name or description. Returns the current workspace projection and version. |
| POST /workspaces/{id}/invitation | Owner rotates the code. Optional `expiresAt` accepts a future RFC 3339 timestamp with an explicit offset. |
| DELETE /workspaces/{id}/invitation | Owner revokes the current invitation. Returns the updated workspace projection. |
| POST /workspace-joins | Supply `inviteCode`. Returns 201 with the member projection. Teacher accounts join as ordinary members. Rate-limited. |
| GET /workspaces/{id}/memberships | Member-visible roster, paginated 20 per page, optional name search. Includes membership identifiers, role, join time and display name, with no email addresses. |
| DELETE /workspaces/{id}/memberships/me | A non-owner leaves. Returns 204. |
| DELETE /workspaces/{id}/memberships/{membership} | Owner removes a scoped non-owner membership. Returns 204. |
| DELETE /workspaces/{id} | Owner retires the workspace and its dependent records. Returns 204. |

Single resources use `data`. Identifiers are strings, dates are UTC instants, and `version` is an integer. The workspace response includes `membershipRole`, `canManage`, `memberCount` and `projectCount`. The owner projection includes the current invite code and its dates. Codes are eight alphanumeric characters, reusable by default and have no expiry unless specified. Rotation immediately invalidates the prior code. Codes are stored using a keyed lookup and encrypted display value.

Missing session returns 401, insufficient access within a visible workspace returns 403, and foreign or missing resources return 404. Invalid input or invitation returns 422, a missing version precondition returns 428, and a stale version returns 412. Duplicate membership, owner removal, or idempotency-key reuse with a different payload returns 409. Workspace mutations serialize under account and workspace locks. A matching receipt can replay for 24 hours without writing the mutation again. Current access is checked before returning any workspace data. Deletion and departure replay return an empty 204. Expired keys remain reserved until a retention mechanism is implemented.

Removing membership deletes affected active assignments and project memberships, increments affected task versions, and retains submissions, reviews and authored history. Retiring a workspace deletes its dependent records and marks associated files for purge before detaching them. Physical file cleanup is deferred to the storage phase. No schema changes are required.

The prototype shows an owner-only join-code view with regeneration. The backend keeps the existing frontend service's case-insensitive eight-character code format. The frontend adapter can map the workspace projection into its current workspace and membership objects. Controlled teacher provisioning remains outside this phase.
