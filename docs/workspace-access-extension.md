# Phase 7.6 workspace access extension

## Audit

The current 20-table schema supports active membership, owner identity and one rotatable invitation code per workspace. It has no visibility column, administrator assignment, or applicant decision record. Reusing active membership rows for pending applicants would grant them access through existing workspace, project and roster checks. The existing invitation lookup can support code-based joining but the short code should stay out of shareable URLs.

## Approved changes

Use additive migrations and preserve existing records.

| Table | Proposed change |
| --- | --- |
| `workspaces` | Add `visibility` with private as the default and backfill behavior. Index visibility for authenticated discovery. |
| `workspace_memberships` | Add a member/administrator designation for active memberships. Ownership remains on the workspace record. Only the owner can grant or revoke administrator privileges. |
| `workspace_invitations` | Add nullable unique link-token digest and encrypted link-token fields. Generate a separate high-entropy token for shareable links. The current code and link share rotation, revocation and expiry. Existing codes keep working; existing links can be issued on rotation. |
| `workspace_join_requests` | Add one new table for applicant, workspace, status, method, decision actor and timestamps. Use a nullable generated marker and a unique key to allow only one pending request per workspace and applicant while retaining decision history. |

### Permission and privacy decisions

- Public discovery requires an active authenticated account. Return only the workspace identifier, name, description and visibility. A private invitation preview requires a valid credential and returns the same limited fields. Member, project, task and roster routes continue to require active membership.
- Restrict registered-account search to owners and authorized administrators. Require an exact email supplied by the caller, rate-limit requests, and return only the eligible account identifier, display name and role. No email echo, partial email search or global browsing. The user approved this directory scope.
- Owners control workspace visibility, deletion and administrator designation. Administrators can manage invitations, review requests, and add or remove ordinary members. They cannot appoint or remove other administrators, remove the owner, alter ownership or override owner-only settings.
- Both active student and teacher accounts are eligible to join as ordinary members. Pending, rejected and cancelled requests grant no access. Direct addition is atomic for a batch, creates ordinary memberships, and resolves any matching pending requests as approved. Disabled accounts are ineligible, including at decision time.
- A repeated valid request returns the existing pending request. Rejected or cancelled applicants can submit again using a currently valid method. Removed members can rejoin public workspaces or submit a new private request; previous admin privileges and operational assignments are not restored. No permanent ban is proposed.
- A visibility change affects subsequent joins. Existing members and pending decisions are preserved. Rotation, revocation and expiry block new credential-based requests, while an already submitted request can still be reviewed. The applicant must explicitly confirm joining before any membership or request is created.

## API

All paths are under `/api/v1` and require an active cookie session. State-changing calls also require CSRF protection. Mutations accept an idempotency key as described in the [base contract](backend-workspaces.md). `W` denotes `/workspaces/{id}`.

| Endpoint | Request and result |
| --- | --- |
| GET /workspace-discovery | Optional name search and pagination. Returns only safe public previews. |
| POST /workspace-invitation-preview | Exactly one of `inviteCode` or `linkToken`. Checks validity and returns a safe preview, without creating membership or a request. |
| POST /workspace-joins | Same credential fields. Explicit confirmation creates membership (201) or returns the caller's private-workspace request (202). A repeated pending application returns the existing request. |
| POST W/join | Explicitly joins a currently public workspace. No invitation required. |
| GET /workspace-join-requests | Applicant's paginated history. |
| DELETE /workspace-join-requests/{request} | Applicant cancels their pending application. |
| GET W/join-requests | Owner/admin paginated request history with the limited applicant profile. |
| PATCH W/join-requests/{request} | Owner/admin sends `status: approved` or `rejected`; concurrent decisions conflict once one commits. |
| POST W/member-lookup | Owner/admin supplies exact `email` in the body. Returns a limited account projection or null. |
| POST W/memberships | Owner/admin supplies `userIds` as an array of up to 20 distinct opaque strings. Adds eligible users as ordinary members and resolves their pending requests in one transaction. |
| PATCH W/memberships/{membership} | Owner sends `designation: member` or `administrator`. |
| POST /workspaces and PATCH W | Optional `visibility: private` or `public`. PATCH remains owner-only and version checked. |

Owner/admin responses include `inviteLinkToken` for building a Phase 8 shareable URL. Do not log it or place it in backend request URLs. Confirmation and preview rate limits use requester and IP; exact-email lookup has separate, tighter limits. Invalid credentials return 422 with the same generic reason for missing, expired and revoked credentials; 403/404 protect admin actions and foreign resources. Mutations and request decisions use current membership and workspace locks. Development migration remains a separate approval.

## Phase 8 frontend handoff

Add public workspace discovery, code entry, a dedicated invitation link landing route, applicant status and cancellation, owner/admin review, an add-members dialog and owner visibility settings. Preserve the internal join destination across login or student registration, validate that return path, then show the safe preview and require explicit confirmation. Keep link credentials out of query analytics, third-party requests and referrers. Add notifications for directly added members when notification delivery is implemented.

## Development migration checkpoint

The read-only preflight confirmed MySQL 8.4.13, the local restricted runtime account, and the six expected Phase 7.4 migration entries. All 20 application tables were empty. The ignored `artifacts/recovery/phase-7.6-workspace-access/` checkpoint records the preflight, applied ledger, repository HEAD and SHA-256 checksums for all seven migration files. There were no application rows to export. The migration runner must recheck that inventory, the checksum and the isolated schema grants before applying only the workspace access migration.

Only the approved seventh migration was applied. The six prior ledger entries were preserved. The restricted runtime account verified 21 InnoDB application tables, seven ledger entries, 74 indexes including the ledger, 35 foreign keys and eight enforced checks. Verification checked the new column defaults, link-token uniqueness, pending-request uniqueness and admission history relationships. All application tables were empty. No reset, rollback or seeding ran.

The temporary migration account used SELECT, INSERT, CREATE, ALTER, INDEX and REFERENCES scoped to `sthapna_db`. The administrator confirmed its removal. MySQL rejected the retired login with error 1045, and its saved password was cleared from ignored `backend/.env.migration`. The normal runtime account passed the full read-only inventory check again with DML-only grants. Phase 7.6 is complete. Phase 7.7 awaits approval.
