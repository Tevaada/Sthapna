# Phase 7.2 database design

**Proposed for approval.** This design covers 20 MySQL tables, including sessions, file lifecycle state, notification reads and request receipts. No SQL, Laravel installation or migration was run.

## Baseline and conventions

The approved [architecture](backend-architecture.md), [requirements](backend-requirements.md), [permissions](backend-permissions.md), [API mapping](backend-api-mapping.md), [roadmap](backend-development-roadmap.md) and [frontend handoff](frontend-backend-handoff.md) define the scope. Cross-checks included workspace invitation and cleanup services, project/task permissions, task storage v4, submission and activity validation, channel/resource services, schedule projections and the reusable Edge integration and integrity suites. Those tests establish frontend behavior. The scenario review in this phase is a design walkthrough.

- Target MySQL 8.4 with InnoDB, strict SQL mode, `utf8mb4`, and `utf8mb4_0900_ai_ci` for human text. Use binary comparisons for normalized account and machine keys as specified in the dictionary. Use `snake_case` names and Laravel-compatible unsigned BIGINT identifiers serialized as opaque decimal strings in the API. Composite candidate keys support scoped foreign keys without relying on nonunique parent keys. [MySQL foreign keys](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html)
- Use UTC `DATETIME(6)` for system timestamps and a UTC connection. Session last activity uses Unix seconds for the framework session driver. Project/task date-only values use `DATE`. Calculate today, overdue windows, reminders, and calendar day headings in **Asia/Phnom_Penh**, with Monday week starts. Compare local calendar dates for deadline rules. Format timestamp display independently of deadline calculation.
- Model independent records in separate tables. Store relationships in unique membership and assignment rows. Repeat workspace/project IDs only where a composite foreign key proves scope. Derive project completion percentage, submission state, calendar, inbox notices and dashboard counts from authoritative data. Keep JSON limited to typed activity changes. Store evidence files in private storage.
- API validation, scoped queries, and server policies remain mandatory. Foreign keys establish lineage and uniqueness. They do not identify the authenticated actor or authorize a response.

## Identity, ownership and invitations

Users have one global role. A workspace has one owner user and a membership row for that owner, created atomically. Derive the API membership role by comparing the user to `owner_user_id`. Do not duplicate owner state in the membership table. Teacher ownership is required for management. Joining with a teacher account confers ordinary membership. Reject removal of the owner and defer ownership transfer.

Normalize email with the same trim and lowercase policy at registration and login. Use a binary-compared normalized email and a unique key. Store Laravel-generated password hashes only. Use database sessions with no personal-access-token table for this browser-only scope. Use account suspension and session invalidation for administrative access removal. Hard account deletion and historical author redaction require an approved policy. Domain references restrict deletion while history exists. For the public rollout, approve teacher onboarding before allowing any account to self-register as a teacher. Proposed roster default is display name and role, with the existing nullable avatar returned as null until avatar uploads are in scope. Existing email visibility requires approval before changing the API projection. The proposed 100-character display name and 254-character email caps are new server-side limits that require matching frontend validation before cutover.

Store one invitation row per workspace. Preserve the eight-character uppercase alphanumeric, reusable code and current no-expiry default. Use framework randomness, a unique keyed lookup digest and authenticated encryption for the owner-visible code. Trim and uppercase on input. Rate-limit joins. On expiry or revocation the code cannot be used. Expiry and revocation fields are available for a later operator workflow. Rotation, expiry and revocation controls need approval before exposure in the UI. An already-joined account receives a conflict. Rejoining grants workspace membership only.

## Work, evidence and collaboration

Projects belong to a workspace. Tasks belong to a project and cannot move through ordinary editing. A project member must also belong to the workspace. An assignment must pair a task with a current member of that exact project. Owners are ineligible as assignees in their own workspace. Owner task creation, optional assignment selection, assignment differences and activity commit together. Keep project status and task execution status independent. Compute progress as the floored percentage of completed tasks, returning zero when the project is empty.

Submission attempts are immutable histories. Number attempts per task and submitting user, starting at one and incrementing from the largest prior number. Submission authors and reviewer IDs reference users so history survives membership removal. Review is a one-to-zero-or-one relationship. The API returns Submitted while no review exists, or the saved decision once reviewed. This produces the existing approved/revision-required states without storing a conflicting status in two rows.

Use the existing channel keys `announcements`, `general`, and `questions-and-help`. Bootstrap them with the workspace. Plain-text discussions support replies in the same channel, author edits and deletion tombstones. Deleting a discussion clears its body and outgoing reply pointer and retains inbound references. Owners can pin announcements, which have titles and no replies. Announcement deletion removes the post. Resources are workspace-scoped files or links. The existing edit action changes title/category and a link resource's URL. A file resource keeps its original file. Use safe attachment delivery and version-check edits and deletes. Replacing bytes on an existing resource requires a separate workflow decision.

## Notifications and collections

Use source-derived notices with durable per-user read rows. This supports the existing disappearing reminders and access-scoped inbox without a duplicate notice table. Produce stable digests from a canonical namespace and tuple of workspace, notice kind, subject and durable event reference. For assignments use the assignment ID. For deadline edits use activity ID and current assignment timing. For reminders use the task and due date. For submissions, reviews and announcements use their durable row IDs. Include a canonical namespace version so encoding is stable across releases.

Preserve current audiences. Student assignees get eligible assignment, deadline change and near-due notices. Reviewers receive submission notices. Current assignees get outcomes for their own attempts. Members receive others' announcements posted on or after joining. Filter all sources against current access before applying read rows or counts. Never include evidence or feedback in a notice. Read data is scoped to the current user. Inactive membership conceals associated notices while retaining read markers in case access is later restored. Calendar and dashboards remain derived and date/scoped filters run before pagination.

## Design decisions to approve

- Approve the proposed timezone, MySQL and Laravel deployment versions, teacher onboarding, and roster projection.
- Confirm invitation lifecycle controls, backup retention, account redaction/deletion, file quotas and content screening before production use.
- Confirm receipt retention against client retry windows and decide provider-specific file deletion/retry schedules.
- A real local-data import, new notification delivery channels, arbitrary calendar events, account recovery and custom channel administration remain outside the current scope.

See the [ERD](database-erd.md), [table and column dictionary](database-dictionary.md), and [constraint and scenario review](database-constraints.md).
