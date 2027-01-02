# Sthapna frontend handoff

Phase 6.22 established the integration baseline. Phase 6.23 added the final visual, contextual navigation and task assignment changes. Authentication, permissions, coordination, and files currently run in one browser origin. Browser-local checks describe application behavior. The backend will own identity, authorization, durability, and file access. Phase 7.1 records the proposed [architecture](backend-architecture.md), [requirements](backend-requirements.md), [permissions](backend-permissions.md), [REST mapping](backend-api-mapping.md) and [roadmap](backend-development-roadmap.md).

## Routes and access

| Area | Routes | Browser-local access |
| --- | --- | --- |
| Entry and account | /, /login, /signup, /account | Login and signup are guest routes. Account shows the current public session projection. Protected return paths are allowlisted and still go through destination guards. |
| Workspace entry | /workspaces | Workspace membership governs visibility. Teachers can create workspaces. Authenticated accounts can join by invitation code. |
| Dashboard and operations | /workspaces/[workspaceId]/{dashboard,projects,tasks,settings} | WorkspaceGuard is the route boundary. Teacher owners manage their workspace and work items. Member views follow project membership and task assignment. Settings uses section=members for the existing roster. |
| Assignments and evidence | .../assignments, .../assignments/[taskId] | Eligible assignees submit their own work and see only evidence and reviews they are authorized to see. |
| Reviews | .../review, .../review/[taskId]/[submissionId] | Review actions are restricted to the authorized workspace owner. |
| Collaboration | .../channels, .../resources | Members read workspace content. Members manage their own discussion posts. Owners manage announcements and resources. |
| Calendar and inbox | /calendar, /notifications, .../notifications | Workspace-filtered projections from actual authorized sources. The workspace inbox route remains supported. |

The root AuthProvider supplies a public session projection. AuthGuard protects the shared authenticated layout. WorkspaceProvider supplies membership-scoped workspaces. WorkspaceGuard gates workspace routes and mounts ProjectProvider and TaskProvider. ScheduleProvider supplies authorized calendar and notification projections. The shell shares the global rail, mobile drawer, contextual sidebar, and account menu.

The dashboard, assignment list and review queue reuse the authorized schedule summary. Dedicated details continue to fetch protected notes, links, file metadata and feedback through the scoped task services.

## Services and entity relationships

| Frontend boundary | Responsibilities and entities |
| --- | --- |
| authService | Login, registration, logout and public user lookup. User accounts have a student or teacher role. Workspace ownership is separate from account role. |
| workspaceService | Workspace CRUD, invite code join, membership lookup and removal. The workspace has an owner and membership rows referencing user IDs. Ownership, invitation and removal checks live in the service. |
| persistentProjectService, projectMemberService | Project CRUD and project membership. Projects belong to a workspace. Project membership and task assignment are verified against current workspace membership. |
| taskService | Confirmed task snapshots, task CRUD, status, assignments, activity history, protected evidence and reviews. Tasks reference a workspace and project. Assignments reference tasks and users. Submissions reference tasks and authors. Reviews reference a submission and task. |
| dashboardService and projectProgress | Authorized summaries. Project progress is the floored percentage of completed tasks among all project tasks. A submission or review leaves task execution status unchanged. |
| channelService | Workspace-scoped discussion and announcements. Stable default channel identifiers are derived. Posts reference the workspace, author, and optionally an earlier post in the same channel. Deleted discussion posts erase the body and retain a reply reference. |
| resourceService | Workspace documents and links. Metadata includes workspace, resource, author, timestamps, type, and category. Files have immutable bytes under a workspace/resource key. Version checks reject stale edits and deletes. |
| ScheduleProvider and scheduleModel | Deadline and event projections. Assignment notices, reminders, deadline changes, submissions, review outcomes, and announcements have deterministic IDs. Private evidence and review feedback stay outside inbox projections. |

Task status and submission status are separate enums. One review is saved per attempt. Review eligibility and required revision feedback are checked at the service boundary. Task/project/workspace removal clears task metadata and history through existing cleanup. Membership changes revoke new access and remove stale assignments while preserving applicable historical work. Channel and resource rows become inaccessible at workspace deletion and are physically swept on subsequent authorized reads. File bytes can be pruned after metadata cleanup through the existing attachment cleanup path.

The task forms load eligible project members through `getProjectTaskAssignees`. An explicit assignment change is saved together with task data and activity. Ordinary task edits preserve existing assignments. An ordinary project member may be a student or teacher.

## Persistence and synchronization

| Location | Data and strategy |
| --- | --- |
| sessionStorage, sthapna_session | Tab-scoped mock session. UI observes an in-document session event and storage events. |
| localStorage, sthapna_mock_users | Browser-local registered accounts. Demo fixtures are separate. Registered data may contain genuine user-entered information and requires an approved migration decision. |
| localStorage, sthapna_workspace_data and sthapna_project_data | Workspace/project records and memberships. Both participate in existing coordinated collection writes. |
| localStorage, sthapna_task_data | Schema version 4. Tasks, assignments, activity, submissions, and reviews. Earlier schema versions migrate in place after validation under the existing lock. |
| IndexedDB, sthapna-storage-coordination / revisions | Confirmed collection fingerprints and pending markers. The existing workspace/project Web Lock serializes coordinated reads and writes. Interrupted revisions fail closed. Explicit recovery is outside Phase 6.22. |
| IndexedDB, sthapna-task-attachments / attachments | Submission file blobs, separate from submission metadata. Cleanup removes unreferenced blobs. Download access and metadata are checked against the authorized submission. |
| IndexedDB, sthapna-workspace-channels / workspaces | One validated record collection per workspace. IndexedDB write transactions run while workspace access is confirmed. In-tab events and BroadcastChannel refresh confirmed changes. |
| IndexedDB, sthapna-workspace-resources / resources and files | Metadata and bytes commit and delete in one transaction. Downloads verify stored size, MIME metadata and checksum before release. BroadcastChannel and focus refresh other contexts. |
| IndexedDB, sthapna-notification-preferences / read | Per-user read IDs. Independent transactions merge additions from multiple tabs. Authorized sources determine visibility and unread counts. |

Task, project and workspace synchronization uses same-document change events and native storage events. Channels, resources and notification read state use their own transactional stores and broadcast signals. These mechanisms synchronize tabs in one browser profile. There is no cross-device synchronization.

## Validation and backend contract priorities

- Preserve workspace membership, project membership, assignment and ownership as separate authorization relationships. Recheck them server-side for every read, mutation, download and direct identifier.
- Validate date-only fields consistently. Task deadlines are calendar dates. Submission and activity timestamps are instants. Week displays start on Monday.
- Keep execution states, deadline categories and review decisions separate. Preserve attempt numbering, one review per attempt, revision feedback requirements and private evidence boundaries.
- Enforce attachment and resource limits server-side. Task submissions allow notes, links and files with per-file, total-size and count limits. Resources use a 10 MiB per-file cap, a 100-character title, an extension allowlist and HTTP/HTTPS URLs without credentials. Uploaded files are delivered as downloads.
- Keep channels plain text. Validate reply targets against workspace and channel. Announcements use titles and pinned state. Add durable mutation IDs or equivalent idempotency support for retries.
- Replace auth, workspace, project, membership, task, submission, review, activity, channel, resource and notification service calls with Laravel REST contracts. Preserve useful error categories such as permission, validation, missing, conflict, rejected and uncertain.
- Use server-issued sessions or another approved server authentication strategy. Password updates, recovery, email delivery and verification, MFA, account editing, and production session invalidation are deferred.
- Separate authenticated file delivery from metadata endpoints. Define file retention, storage quotas, upload verification and replacement of browser-local attachment IDs before migration.
- Define stable IDs, relationship constraints, uniqueness for review and attempt sequences, UTC instant handling, and Laravel transaction boundaries. Apply server pagination to large history and list reads.
- Treat browser-local records as prototype data. Build an explicit export/import and identity mapping plan before any migration. Consider stale memberships, legacy schemas, orphaned blobs, pending revisions, inconsistent local records, and quota failures. Automatic recovery of interrupted revisions is deferred.

## Reproducing Phase 6.22 checks

From the monorepo root, run `npm --prefix frontend run build` and `npm --prefix frontend run start -- --port 3324` in separate steps, then run `node frontend/tests/frontend-integration.mjs`. The runner uses Node with native WebSocket support and installed Edge. Set EDGE_PATH and STHAPNA_TEST_URL for alternate environments. Set STHAPNA_SCREENSHOTS to a directory under `artifacts/screenshots/` to capture representative views. The runner starts a fresh Edge profile and uses synthetic accounts. Services loaded into that profile are used for fixture setup and direct assertions. Real user profiles and production source are outside the harness.

Run `node frontend/tests/frontend-integrity.mjs` against the same server for isolated browser-storage migration, concurrency, permission and fault-injection checks.

The repository had no existing Playwright configuration or automated test suite at the start of Phase 6.22. The Edge runner uses the existing Node runtime, Edge, and the repository's existing compiler package for JavaScript-only fixture loading. It introduces no new dependencies.
