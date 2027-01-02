# Phase 7.2 constraints and scenario review

## Enforcement boundaries

| Rule | MySQL enforcement | Laravel enforcement |
| --- | --- | --- |
| Account identity and session | Unique normalized email, role domain and session FK | Normalize credentials, hash passwords, CSRF/session handling, actor resolution, account status and role onboarding. |
| Workspace scope | Workspace owner and membership FKs, unique workspace/user, one current invitation per workspace, unique code lookup | Owner must be a teacher with an active owner membership. Refuse owner removal. Validate invite and account under lock, rate-limit joins, and withhold code from nonowners. |
| Project and task links | Composite FK requires the workspace/project pair and an active workspace membership for project-member rows. Composite task and project-membership FKs require task and assignee in the same project. UQ blocks duplicate assignments. | Enforce workspace role, current membership, assignment eligibility, immutable parent links, and atomic assignee diffs with activity. |
| Dates, status, priority | Enums and date-order checks, DATE boundaries | Validate calendar dates and field lengths. Define today in Phnom Penh, map API labels and authorize narrower assignee status writes. |
| Attempts and reviews | UQ(task, author, attempt), minimum attempt number, review submission PK and FKs, revision feedback check | Allocate per-author attempts under lock, require nonblank normalized revision feedback, authorize current assignment and owner-only review. Serialize evidence and history. |
| Evidence | Scoped FKs, uniqueness of link/attachment position, maximum five positions per attempt per type, size bounds and file reference uniqueness within each binding table | Require at least one evidence item, apply aggregate size/allowlists, enforce one binding across both file tables, check post-revocation access and restrict peer visibility. |
| Collaboration | Valid channel and resource domains, composite in-channel reply FK, scoped resource ownership edges | Derive workspace access, validate post/reply state and author actions, restrict announcements and resources to owner actions, verify file/link shape. |
| Activity, notices and requests | Typed JSON storage, stable ordering indexes, unique read and request keys | Use a strict activity allowlist. Derive each recipient's notices and counts independently of private evidence. Resolve retries against current policy. |

Use deterministic checks for single-row rules. Trim and validate before persistence, and test whitespace and length handling against the existing JavaScript validators. Cross-row and actor-sensitive rules belong in services and policies. MySQL checks do not substitute for those service guards. [MySQL check constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html)

## Transaction and locking plan

Use an exclusive lock on the existing workspace row for workspace-scoped writes in the initial implementation. It gives revocation and task/submission/review actions a common ordering without an extra locking table. A first workspace creation locks the owning user as its root. Within a write, acquire any required user/session-status lock before the workspace, then related project, task and submission rows in parent order, then file rows in ascending ID order. Scope mutations to one workspace per transaction. Membership and current versions must be checked after acquiring locks, using current locking reads where a repeatable snapshot could be stale. Keep uploads and network calls outside the database transaction. Recheck authorization before binding uploaded files. Measure contention before adopting finer locks. [MySQL locking reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html)

- **Tasks and assignments.** Create the task, validate every requested user and add assignments and activity in a single transaction. Updates validate the expected task version and requested membership after lock acquisition. Treat an omitted assignee list as no assignment change. Increment the task version on either metadata or material assignment change, including assignment removals during revocation. Keep a narrow status write and reject stale writes using the agreed HTTP precondition. No-op assignment changes emit no events. Keep progress derived.
- **Submissions.** Validate notes, links and staged evidence. Under lock, confirm current assignment and calculate the next attempt from the persisted maximum for this task and author. Persist the submission, evidence bindings, ready file states, generic activity and receipt together. Different authors have independent sequences. The unique key protects same-author attempts even if another write path is later added.
- **Reviews.** Under the same workspace lock and with the target submission locked, verify owner identity, active scope and absence of a review. Insert review and generic activity together. A competing distinct review receives a conflict. An authorized replay using the same committed request key returns the previously committed result. Task execution and project progress do not change.
- **Idempotency.** Require a stable client key for retryable writes. Derive scope from method, operation and canonical path identifiers, plus the actor in the unique key. Compare a canonical payload digest including ordered evidence and verified file digests. Check authorized committed receipts before applying a stale version or business conflict. Insert the receipt in the same transaction as the mutation. After an ambiguous response, retry the original key or query the authorized result. A different payload under the same key conflicts. Never replay private payload from the receipt. Reauthorize and reconstruct the current result from the stored pointer. If the target was deleted or is no longer visible, return the scoped missing/denial response. For a same-actor replay of a workspace deletion, return only an empty 204 after checking the saved delete receipt, with no former workspace details. If a receipt has expired and the result is uncertain, require reconciliation before repeating the operation.
- **Deadlocks and errors.** Retry only transactions known to have rolled back, with a small bounded retry policy. Recover an uncertain commit through the original key. Preserve drafts on definite rejection. Keep operational exception details out of responses and sensitive data out of logs.

## Private files and deletion order

Validate size, extension and expected content from a bounded server upload, and compute byte count and SHA-256 digest from those bytes. Reserve an opaque key and staged row with the resulting metadata before copying to the private disk. Verify the private object is available before promoting. Preserve the existing allowlists including permitted source-file types as downloads. Never render uploaded active content inline. Set stage cleanup deadlines and verify the staged row under lock when attaching. Protect an in-progress transfer with a bounded staging lease and ensure the sweeper rechecks state before deleting. If the write fails or is rolled back, no ready binding becomes visible and the staged object remains eligible for cleanup. Verify stored size and digest according to the download storage strategy, reject missing/damaged objects and recheck access before issuing a stream. Bytes already streamed cannot be revoked.

On removal or replacement, mark old referenced files `purge_pending` and detach references in the same database transaction. A scheduled job deletes private objects with retry, then deletes the unreferenced registry row after confirming removal. Mark files before cascading away their bindings. Reconciliation also expires abandoned staged rows and handles a crash between object deletion and row deletion. Never physically delete before a committed detachment.

| Operation | Required ordering and retention |
| --- | --- |
| Task deletion | Collect attachment file IDs and mark their file rows pending, then delete task. Cascade assignments, activities, submissions, links, attachments and reviews. |
| Project deletion | Mark evidence files, delete project tasks, then remove project and its remaining membership rows. Other project memberships and files are unaffected. |
| Project or workspace membership removal | Write assignment-removal activities, delete active assignments, then project memberships. On workspace removal delete the workspace membership last. Keep submitted evidence, reviews, posts, activity and private read markers. Rejoining does not restore former operational links. |
| Workspace deletion | Mark resource/evidence files pending. Clear reply links before deleting channels or the root. Delete tasks and projects before workspace memberships to satisfy restrictive relationships. Delete the root with remaining owned records and dependent reads. The endpoint stops returning workspace content at commit. Keep only time-limited inert receipts and registry rows needed for cleanup. |
| Discussion or resource deletion | Discussion keeps a tombstone with blank body, null outgoing reply and preserved inbound refs. Announcements are hard deleted. Resource removal detaches the file and schedules purge. |
| Account deactivation | Disable authentication and invalidate sessions. Keep historical actor IDs. Hard removal, transfer of owned workspaces and retention/redaction are policy decisions. |

Retain submission history through membership changes until parent deletion or a separately approved retention rule. Purge expired sessions and receipts on a schedule. Keep notification read markers until workspace or account deletion, including reminders that may recur when the same due date returns. Set final backup and retention periods before deployment.

## Scenario validation

All 14 paths are supported by the proposed design. These are walkthroughs with expected outcomes, pending DDL and implementation tests.

| Scenario | Predicted database and policy outcome |
| --- | --- |
| 1. Teacher creates a workspace | One atomic write adds workspace, owner membership, reusable invite and three channels, and records the create receipt if required. |
| 2. Student joins | Valid code lookup locks the workspace, rechecks the credential, and inserts one active membership. An existing membership conflicts. |
| 3. Teacher creates a project and adds members | Owner policy authorizes the changes. Composite membership FK rejects a candidate outside the workspace. |
| 4. Teacher creates a multi-assignee task | A single transaction inserts task, eligible assignment rows and activity. One bad candidate rejects the whole write. |
| 5. Student submits evidence | Current assignment is checked inside the lock. Attempt, normalized links/attachments, ready file links and one generic activity commit together. |
| 6. Teacher requests revision | Insert one review with nonblank feedback. The prior attempt projects Revision Required. Feedback is protected. |
| 7. Student submits a new attempt | Next number for this task and author. New attempt initially projects Submitted. Historical review remains attached to the earlier attempt. |
| 8. Teacher approves revised work | One approval applies to the new attempt. Prior decision and execution status remain intact. |
| 9. Student access is revoked | The serialized revocation removes affected assignment/membership rows. Subsequent reads and writes fail policy, including direct downloads. Existing evidence is retained for the authorized owner. |
| 10. Workspace is deleted | Parent graph is retired in the stated order, with ready objects scheduled for purge. Scoped lists, downloads and reflected notice counts no longer show the workspace. |
| 11. Two students submit concurrently | Writes serialize briefly under the workspace lock. Each author can receive attempt 1. Same-author writes would receive distinct consecutive numbers. |
| 12. Two review requests race | One distinct request can insert the primary-key review. The other gets a conflict, or an authorized receipt replay if it was the same request. |
| 13. Upload or transaction fails | Failed staging creates no visible submission. Failed SQL rolls back bindings, activity and receipt. Staged bytes are cleaned on retryable schedule. |
| 14. Mutation is retried after a lost response | The same key and digest resolve the committed receipt after reauthorization. A rolled-back transaction has no receipt and can execute once. Intentional second writes require a different key. |

## Next verification gate

In implementation, verify composite FK behavior on the target MySQL release, date and text boundary parity, concurrent authorization revocation, same-author attempts, duplicate decisions, receipt replay/expiry, and file cleanup interruption. Exercise current authorization rules against real HTTP requests and rerun the frontend integration journeys once the API adapters are connected.

The Phase 7.4 suite passed 78 assertions on MySQL 8.4.13 in `sthapna_test`. It verified migration, rollback, reapplication, constraint rejection, fixture relationships and deletion behavior, then returned the schema to empty. The account is restricted to that schema. Controller policies, concurrent allocation and revocation, object cleanup, receipt replay and cross-table evidence rules remain for the service phases. The schema preserves the structural prerequisites for those checks.
