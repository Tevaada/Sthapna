# Sthapna REST API migration mapping

Proposed contract for planning. Paths below are relative to `/api/v1` unless explicitly marked. `W` means `/workspaces/{workspace}`, `P` means `W/projects/{project}`, and `T` means `W/tasks/{task}`. Task routes resolve the parent project from a workspace-scoped task. Public identifiers are opaque strings at the UI boundary.

The [Phase 7.2 database design](database-design.md) proposes deriving submission status from the one review per attempt, keeping notice reads against derived notice keys, and using Asia/Phnom_Penh for academic date boundaries. These decisions retain the existing response projections. See the [transaction plan](database-constraints.md) for stale updates and committed receipt replay.

Phase 7.5's [authentication contract](backend-authentication.md) specifies the actual session endpoints, response formats and public student registration rule. It does not change the existing browser-local frontend behavior.

Phase 7.6's [workspace contract](backend-workspaces.md) specifies invitation lifecycle, roster projection and write preconditions. The approved [access extension](workspace-access-extension.md) adds discovery, links, requests and delegated membership administration.

Phase 7.7 implements [project CRUD and membership](backend-projects.md), with the scoped eligible-members endpoint, derived progress and mutation preconditions.

Phase 7.8 implements [task CRUD, assignments, status and activity](backend-tasks.md), including date filters and authorized summaries.

Phase 7.9 implements [academic assignments, evidence and reviews](backend-academic.md), including private authenticated downloads and staged-file recovery.

| Existing frontend service boundary | Proposed Laravel endpoints |
| --- | --- |
| AuthProvider, `registerUser`, `loginUser`, `logoutUser` | Unversioned `GET /sanctum/csrf-cookie`, `POST /register`, `POST /login`, and `POST /logout` through the Laravel session flow. `GET /me` returns the current public user projection. Internal public-user lookups become specific fields in scoped resources. |
| `getUserWorkspaces`, `getUserWorkspacesSnapshot`, `getWorkspace`, `createWorkspace`, `updateWorkspace`, `deleteWorkspace` | `GET/POST /workspaces`, `GET/PATCH/DELETE W`. Return the caller's membership and allowed capabilities. Expose the invitation code only to the owner. |
| `joinWorkspace`, `leaveWorkspace`, `getWorkspaceMembers`, `removeWorkspaceMember` | `POST /workspace-joins` with invitation code, `DELETE W/memberships/me`, `GET W/memberships`, `DELETE W/memberships/{membership}`. |
| Persistent project list/snapshots, `getProject`, project CRUD | `GET/POST W/projects`, `GET/PATCH/DELETE P`. Provider replaces local snapshot reads with an authorized query cache. |
| `getProjectMembers`, `assignProjectMember`, `removeProjectMember` | `GET P/memberships`, `PUT/DELETE P/memberships/{user}`. Use a scoped eligible-candidates projection for member management where needed. |
| `getWorkspaceTasks`, `getTasks`, task snapshots, `getTask`, `createTask`, `updateTask`, `deleteTask` | `GET/POST W/tasks`, `GET/PATCH/DELETE T`. Create takes project and optional assignee IDs. Edit keeps the parent unchanged. Omitted assignee IDs preserve the current selection, while an explicit empty array removes all assignees. A supplied replacement runs atomically alongside task and activity changes. |
| `updateTaskStatus` | `PATCH T/status` with a status and version precondition. Allows current assignees under policy. |
| `getProjectTaskAssignees`, `getTaskMembers`, `assignTaskMember`, `removeTaskMember` | `GET P/eligible-task-assignees`, `GET T/assignees`, `PUT/DELETE T/assignees/{user}`. The manual modal and task form share one assignment implementation. |
| `getTaskActivities` | `GET T/activities`, newest first with cursor pagination. Keep public change fields and actor projection. |
| `getTaskSubmissions`, `submitTask`, dedicated assignment details | `GET/POST T/submissions`, `GET T/submissions/{submission}` for authorized details. Assignment list uses `GET W/assignments` with the caller's authorized assignments and latest-attempt summaries. Submission creation uses multipart when attaching evidence. |
| `getTaskSubmissionAttachment`, `cleanupTaskSubmissionAttachments` | `GET T/submissions/{submission}/attachments/{attachment}/download`. Internal cleanup service replaces the browser cleanup endpoint behavior. |
| `reviewTaskSubmission`, review queue and details | `GET W/reviews` for the scoped queue, `GET T/submissions/{submission}` for protected details, and `POST T/submissions/{submission}/review` for one decision. |
| `listChannels`, `writeChannelPost`, `listAnnouncementNotifications` | `GET W/channels`, `GET W/channels/{channel}`, `GET/POST W/channels/{channel}/posts`, `GET/PATCH/DELETE W/channels/{channel}/posts/{post}`. [Phase 7.10 contract](backend-channels.md). Notices remain deferred to the inbox projection. |
| `listResources`, `openResource`, `writeResource` | `GET/POST W/resources`, `GET/PATCH/DELETE W/resources/{resource}`, and `GET W/resources/{resource}/download`. Creation accepts file or link. Edits change title/category and, for link resources, URL. Existing file bytes remain fixed. |
| `getWorkspaceSchedule`, ScheduleProvider, notification reads | `GET /calendar?from&to&workspace&status`, `GET /notifications?workspace&read&cursor`, and an idempotent read-state endpoint such as `PUT /notifications/{notification}/read`. Workspace inbox uses the workspace query. Support the current bulk read action with a scoped bulk endpoint if API parity requires it. |
| Dashboard and workspace statistics services | `GET W/dashboard` with an agreed projection or view parameter, `GET W/statistics` for shared workspace counts when needed. Derive counts from authorized records independently of page filters. |

## Wire conventions

- JSON resources use `data` and optional `meta` and pagination links. Use one documented casing and stable enums. Keep frontend view-model names and existing labels through adapters. Return capability flags only as UI hints. Ignore or reject unexpected writable fields consistently.
- Use `200` for resource reads and updates, `201` for creates, and `204` for bodyless deletion or logout. Use `401` for absent/expired sessions, `403` for policy denial on visible resources, and `404` for missing or concealed records. Use `422` with field errors for validation, `409` for workflow conflicts, `412` for failed version preconditions, `419` for CSRF token mismatch under the selected Sanctum setup, and `429` for throttling. Keep internal exception details outside user messages. Document a stable application error code and correlation ID.
- Allowlist filters and sorts. Use workspace scope before filter and count queries. Preserve task search, project, priority, deadline, mine and all seven sort options through a stable secondary identifier. Use cursor pagination for activity, posts, submissions, inbox and review history. Board/List must receive consistent ordered data and totals. Add other pagination when collection size warrants it.
- Send date-only fields as `YYYY-MM-DD` or null. Send instants as RFC 3339 UTC. Calendar day boundaries, reminders and due-soon calculation must share the approved time zone rule. Keep Monday as the calendar week start.
- Send validated multipart uploads with the evidence payload and idempotency key. Keep download endpoints authenticated and uncached for private content. Names, reported MIME, length and ownership from the client are untrusted. Return small file metadata objects to authorized detail callers.
- Use a version token or ETag for stale-sensitive writes. Scope an idempotency key to actor and operation, persist the payload fingerprint and committed outcome, and reject reuse with a different payload. Distinguish a rejected write from an unknown acknowledgment. Reconcile a lost response with the same key or a fresh authorized read. Clear optimistic state or preserve the draft according to the result. Never retry a state-changing request with a new key automatically.

## Incremental cutover

1. Introduce a common API transport and explicit mock/API mode. Preserve exported frontend service interfaces and provider result shapes while replacing their implementations feature by feature. Keep request cancellation and scope checks so late responses cannot populate a new account or workspace.
2. Connect server auth and the workspace membership foundation first. Move related write domains together so project, membership and task relationships share one authoritative data source. Avoid browser-local fallback for an API failure or dual writes to both sources.
3. Move task activity, evidence and review as a connected workflow. Move calendar, inbox and dashboard once their data dependencies are available. Integrate channel and resource files with the same authenticated storage boundary.
4. Preserve existing loading, empty, validation and retry patterns. Map permission denial, missing records, conflict, rejected writes and uncertain outcomes into the existing UI semantics. Refetch after mutation and focus, and evict data on logout or membership change.
5. Keep bundled demo and test data as explicit development seeds. Browser-local accounts and records may include real user-entered data even though the backend is a prototype. Leave them in place. Any later import requires approval, consent, an export/mapping specification, referential validation, attachment reconciliation, dry-run reporting and approved identity remapping. Never import local passwords, salts or hashes.

Contract tests should assert response shape, stable sort, permission filtering and exact download content. Existing isolated Edge workflows are consumer acceptance tests for the adapters.
