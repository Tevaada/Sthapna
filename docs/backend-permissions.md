# Sthapna backend permissions

## Permission matrix

Roles refer to the current workspace. An ordinary member can be a student or a teacher. A teacher who joins another teacher's workspace has the same scoped member permissions. An owner is the teacher who holds the active owner membership and matches the workspace owner identifier.

| Protected operation | Teacher owner | Ordinary member | Guest or outsider |
| --- | --- | --- | --- |
| Register and log in | Guest entry only when signed out | Guest entry only when signed out | Public authentication entry |
| View own account and sign out | Yes | Yes | No |
| Create a workspace | Yes | Teachers only | Signed-in teachers only, regardless of existing workspace membership |
| Join by invitation | As an authenticated account without membership in that target | Same | Authenticated outsider with valid code |
| View workspace and roster | Yes | Yes, projected member information | No |
| View invite code, edit/delete workspace, remove ordinary members | Yes | No | No |
| Leave workspace | No | Own membership | No |
| List and view projects | All workspace projects | Current project membership | No |
| Create/edit/delete projects and manage project memberships | Yes | No | No |
| View tasks and task activity | All workspace tasks | Current project membership and task assignment | No |
| Create/edit/delete tasks, manage assignees and read eligible candidate lists | Yes | No | No |
| Update task status | Yes | Current task assignee with active project/workspace memberships | No |
| Submit evidence | No | Current task assignee with active project/workspace memberships | No |
| Read evidence, feedback and attachments | Workspace submissions | Own attempts with current task access | No |
| Review an attempt | Yes, one decision on an eligible submitted attempt by another user | No | No |
| Read channels and announcements | Yes | Yes | No |
| Post in discussions, edit/delete discussion posts | Post and manage own | Post and manage own | No |
| Publish/edit/delete/pin announcements | Yes | No | No |
| Browse resources and download files | Yes | Yes | No |
| Add, replace and delete resources | Yes | No | No |
| Calendar, dashboard, notifications | Scoped projections and own inbox state | Scoped projections and own inbox state | No |

The assignment surface accepts both ordinary member roles. Student-only assignment/deadline notification branches are distinct from assignee eligibility. Review details still require the workspace owner even when a member's account role is teacher. Confirm the agreed production projection of roster fields before exposing email addresses. The current roster service uses a public user projection that includes email.

## API enforcement

1. Resolve the actor from the server session. Never accept role, actor, owner or author assertions from request payloads. Set actor IDs and timestamps in server actions.
2. Scope every nested identifier to its workspace and parent. Apply identical policy filters to records, existence checks, counts, activity, calendar, inbox and search. Return a generic missing response for foreign or invisible records. Use forbidden responses for visible resources when the action is disallowed.
3. Evaluate membership, assignment eligibility and author on each request. Recheck inside transactional writes after taking the relevant locks. Accept an assignee only when an active ordinary workspace membership and active membership in that exact project both exist. The workspace owner cannot be assigned under the current rule.
4. Enforce submission ownership independently of task access. Co-assignment grants no access to another member's submission or review. Generic task activities and dashboard/inbox payloads omit notes, links, attachment metadata and feedback. Protect attachment and resource downloads with the same policies as their parent record. Keep bytes off the public disk, use opaque storage identifiers and serve safe attachment filenames.
5. Revoke operational relationships in the same transaction as membership deletion. Avoid stale cached authorization and recheck file access before serving bytes. Already delivered bytes remain outside revocation control. Preserve historical evidence for authorized owners after membership removal.
6. Treat preflight validation, role-aware UI and disabled duplicate controls as usability aids. Revalidate input on the server, enforce scoped unique constraints and prevent stale versions from overwriting current records. Apply idempotency to retryable writes with actor and operation scope. Reauthorize before returning a replayed response.

## Priority tests

Test owner, assigned student, assigned teacher member, project-only member, workspace-only member, authenticated outsider and guest. Exercise direct foreign IDs, alternate parent paths, stale sessions, revoked project/workspace membership, co-assignee privacy, private file download and unauthorized list counts. Run races between revocation, submission, review and download under real MySQL transactions. Verify a revoked actor receives no stale replay payload.

Source anchors include `projectPermissions.js`, `taskPermissions.js`, `useAcademicAccess.js`, `workspaceService.js`, `taskService.js`, `channelService.js`, `resourceService.js` and `scheduleModel.js`. See the [architecture](backend-architecture.md) for the proposed session boundary and [API mapping](backend-api-mapping.md) for response semantics.
