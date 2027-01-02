# Sthapna backend architecture

Phase 7.9 implements the [private evidence lifecycle](backend-academic.md#private-storage-lifecycle) with a non-serving Laravel disk, staged registry rows, authenticated and integrity-checked downloads, and retryable cleanup.

Phase 7.1 planning baseline. The Phase 7.3.1 monorepo contains Next.js in `frontend/` and the Laravel foundation in `backend/`. The Next.js App Router frontend retains its JavaScript and JSX UI. The application database schema remains planned for Phase 7.4.

## Frontend audit

| Surface | Routes and active boundaries |
| --- | --- |
| Entry and account | `/`, `/login`, `/signup`, `/account`. Root AuthProvider and scoped AuthGuard/GuestGuard manage the mock session and protected return navigation. |
| Workspace | `/workspaces`, `/workspaces/[workspaceId]/{dashboard,projects,tasks,settings}`. WorkspaceProvider and WorkspaceGuard scope visible workspaces. ProjectProvider and TaskProvider load authorized records and invalidate stale requests. Workspace settings includes the roster. |
| Academic work | Workspace `assignments`, `assignments/[taskId]`, `review`, `review/[taskId]/[submissionId]`. Authorized snapshots support lists. Dedicated details fetch protected evidence. |
| Collaboration | Workspace `channels` and `resources`. Module services handle permissions and independent storage. |
| Schedule | `/calendar`, `/notifications`, and workspace `notifications`. ScheduleProvider combines scoped task/submission summaries, announcements and read state. |

| Browser system | Current implementation and retirement boundary |
| --- | --- |
| Identity | `sthapna_session` is a tab-scoped public session projection. `sthapna_mock_users` contains local registered accounts with browser-generated password hashes. Bundled demonstration accounts are separate fixtures. These are local prototype mechanisms. |
| Core records | Workspace collection and membership in localStorage. Project storage is v1. Task storage is v4 with tasks, assignments, activity, submissions and reviews. v1–v3 task records are validated and migrated locally. |
| Core coordination | Shared Web Lock serializes reads and mutations. IndexedDB stores confirmed fingerprints and pending revision markers. Reads verify collection state, writes attempt rollback, and interrupted or unverifiable state fails closed. Same-tab events and native storage events trigger fresh reads. |
| Files and collaboration | IndexedDB stores submission blobs separately from task metadata, channel collections per workspace, and resource metadata and bytes in transactional stores. Channels and resources refresh through local events and BroadcastChannel. Resource downloads check size, stored metadata and digest. Submission downloads verify record scope and metadata. |
| Notification state | IndexedDB stores read IDs per user. Notifications and calendar are projections from currently authorized data. |
| Error and race handling | UI disables duplicate submits, preserves drafts on recoverable failures and rejects stale scoped responses. Edit versions and assignment baselines guard overwrites. An uncertain write prompts reconciliation. There is no cross-device browser-storage coordination. |

Source anchors under `frontend/` include `src/app/`, `src/features/*/context/`, `src/features/projects/storage/storageWriteCoordinator.js`, `src/features/tasks/storage/taskStorage.js`, `src/features/tasks/services/taskService.js`, `src/features/channels/`, `src/features/resources/`, and `src/features/schedule/`. The existing handoff describes store names and the browser harness.

## Responsibility split

| Layer | Responsibilities |
| --- | --- |
| Next.js | Routes, contextual navigation, client form feedback, draft state, accessible interactions, presentation and loading states. Providers preserve existing UI contracts and consume API service adapters. Cache by account and workspace and invalidate after mutations, role or membership changes, focus and sign-out. Keep UI-only preferences local. |
| Routes and middleware | Version protected resource APIs under `/api/v1`. Resolve sessions, enforce CSRF on state-changing requests, constrain route parents, and apply focused throttling for authentication, invitations and writes. |
| Controllers and Form Requests | Controllers translate validated requests into actions and return API Resources. Form Requests normalize and validate allowed fields, enum values, dates and file limits. Policies and action services recheck relationships. |
| Eloquent and Policies | Models represent relationships with scoped queries. Policies cover collection queries, detail reads, mutations and files. API Resources explicitly select public and private fields. |
| Action services and transactions | Keep atomic writes in services for assignment, membership revocation, submission, review and deletion. Use MySQL transactions, scoped row locks, uniqueness and consistent lock ordering. Recheck membership and version inside the transaction. Append activity and any persisted notification state in the same commit. |
| Files | Use a private Laravel disk with opaque object identifiers. Stage validated uploads, commit metadata only after bytes are available and clean up failed or orphaned objects through a retryable cleanup task. Authorize every download and deliver as an attachment. |
| Notifications and tests | Start with scoped inbox queries plus durable per-user read state. Use foreground refresh and invalidation before considering realtime. Write Laravel HTTP/policy tests, MySQL integration tests for races, and rerun existing Edge journeys through API-backed adapters. |

## Recommended session and deployment model

Use first-party Sanctum cookie sessions. Prefer serving Next.js and Laravel behind one HTTPS origin. Route the Laravel API, auth and CSRF paths to Laravel at the reverse proxy. Begin by obtaining the CSRF cookie, then authenticate through Laravel and use the session cookie with CSRF protection for subsequent writes. Use an HttpOnly, Secure session cookie in production, renew the session identifier on login, invalidate the session on logout and keep credentials outside browser storage. Configure session expiry and prevent shared caching of private responses. If separate subdomains are required, keep them under the same site and explicitly configure trusted stateful origins, credentialed CORS, cookie scope and local ports. Select the Laravel/PHP release and deployment topology before implementation. [Laravel Sanctum SPA authentication](https://laravel.com/docs/13.x/sanctum#spa-authentication)

Use a single deployable Laravel application and one database. Keep the private filesystem and a scheduled cleanup task for the initial delivery. Introduce object storage or additional infrastructure only if deployment requirements justify it.

## Preliminary entities and integrity

These relationships were the Phase 7.1 starting point. Phase 7.2 proposes keys, columns and indexes in the [database design](database-design.md) and [dictionary](database-dictionary.md). Schema approval and migration implementation are pending.

| Entity group | Relationships and candidate invariants |
| --- | --- |
| Users and sessions | Unique normalized account email. Roles are teacher or student. Session state is server-owned. |
| Workspaces, invitations, workspace memberships | One owner per workspace and one membership per user/workspace. Invitations resolve only within their workspace. Leaving or revocation removes operational access. Decide whether invitation metadata needs a separate entity or belongs to the workspace initially. |
| Projects and project memberships | Project belongs to a workspace. Project membership requires an active parent workspace membership. Unique project/user membership. Project member removal and task assignment cleanup are atomic. |
| Tasks and task assignments | Task belongs to one project in the same workspace. Unique task/user assignment, assigner and assignment time. Every assigned user must currently be an eligible project member. Task project remains immutable through edit. |
| Submissions, links, attachments and reviews | Submissions belong to tasks and authors, with unique task/author/attempt numbering. A review belongs to one submission with at most one decision. Links and attachment metadata belong to the attempt. Decide normalized link representation in Phase 7.2. |
| Task activities | Scoped to task and actor, with event type, UTC instant and approved changes. Submission/review events omit evidence, decision and feedback. |
| Channels, posts and announcements | Stable workspace channel keys. Posts have authors and optional in-channel reply parents. Announcements can use a channel-specific post representation. Preserve discussion tombstones and distinguish hard-deleted announcements. |
| Resources and resource files | Belong to workspace and author, have category and file/link kind. Replacements are versioned and bytes remain private. |
| Notification reads and request receipts | Recipient-scoped read state keyed to stable notice identities. Consider a durable receipt keyed by actor, operation scope and idempotency key for retryable creates. |
| Calendar and dashboards | Authorized queries and derived summaries. No independent calendar event or dashboard statistic entity is needed for current features. |

See the [requirements](backend-requirements.md), [permission matrix](backend-permissions.md), [API mapping](backend-api-mapping.md), and [roadmap](backend-development-roadmap.md).
