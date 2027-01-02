# Sthapna backend permissions

## Permission matrix

Roles refer to the current workspace. An ordinary member can be a student or a teacher. A teacher who joins another teacher's workspace has the same scoped member permissions. An owner is the teacher who holds the active owner membership and matches the workspace owner identifier.

| Protected operation | Teacher owner | Ordinary member | Guest or outsider |
| --- | --- | --- | --- |
| Register and log in | Guest entry only when signed out | Guest entry only when signed out | Public authentication entry |
| View own account and sign out | Yes | Yes | No |
| Create a workspace | Yes | Teachers only | Signed-in teachers only, regardless of existing workspace membership |
| Join by invitation or public discovery | As an authenticated account without membership in that target | Same | Active authenticated outsider. Public joining is immediate. Private invitations create a pending request. |
| View workspace and roster | Yes | Yes, projected member information | No |
| Manage invitations and ordinary memberships, decide requests and exact-email lookup | Yes | Delegated administrator only | No |
| Change visibility, appoint or demote administrators, remove administrators, edit or delete workspace | Yes | No | No |
| View and cancel own pending requests | Yes, as applicant in a different workspace | Yes, as applicant | Active authenticated applicant |
| Leave workspace | No | Own membership | No |
| List and view projects | All workspace projects | Current project membership | No |
| Create/edit/delete projects, list project rosters and candidates, add/remove project members | Yes | No, including delegated workspace administrators | No |
| View tasks and task activity | All workspace tasks | Current project membership and task assignment | No |
| Create/edit/delete tasks, manage assignees and read assignment rosters or candidate lists | Yes | No, including delegated workspace administrators | No |
| Update task status | Yes | Current task assignee with active project/workspace memberships | No |
| List personal assignments and submit work | No as owner of that workspace | Current task assignee with active project/workspace memberships | No |
| Read evidence, feedback and attachments | Workspace submissions | Own attempts with current task access | No |
| Read the review queue and review an attempt | Yes, one decision on an eligible submitted attempt by another user | No, including delegated workspace administrators | No |
| Read channels and announcements | Yes | Yes | No |
| Post in discussions, edit/delete discussion posts | Post and manage own | Post and manage own | No |
| Publish/edit/delete/pin announcements | Yes | No, including delegated workspace administrators | No |
| Browse resources and download files | Yes | Yes | No |
| Add, replace and delete resources | Yes | No | No |
| Calendar, dashboard, notifications | Scoped projections and own inbox state | Scoped projections and own inbox state | No |

Delegated administrators are active members with explicit workspace designation. They have the listed workspace administration rights, with no inherited project or task management authority. The workspace roster omits email. Account lookup uses an exact known email and returns only ID, display name and account role for eligible accounts. Pending applicants remain outside all protected workspace resources. The assignment surface accepts both ordinary account roles. Review details still require the workspace owner even when a member's account role is teacher.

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
