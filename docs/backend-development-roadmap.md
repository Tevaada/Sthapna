# Sthapna backend development roadmap

## Phase 7.1 preflight

- The current source contains the Phase 6.23 assignment correction. Create and Edit use a searchable multi-select, fetch candidates from authorized project membership, and save requested assignment changes with task metadata and activity through the existing lock. The latest recorded isolated Edge run for that correction passed 43 checks with zero failures.
- The directory cleanup is present. Root phase screenshot folders are gone, the original ZIP is in the parent directory, and the extracted `prototype-reference/` is still present. Generated evidence is consolidated under ignored `artifacts/`. The cleanup's lint, production build and Git whitespace checks passed.
- Reviewed `AGENTS.md`, `README.md`, the frontend handoff, the Phase 6.22 report, the App Router tree, feature services/providers, storage, validators and reusable tests. README describes an older mock project service. The current project lifecycle uses `persistentProjectService`.
- The workspace is on `main` with existing staged, unstaged and untracked frontend work. This planning phase leaves that work intact. The reusable Edge integration and integrity suites cover the relevant frontend baseline. Prior results are historical, with no new browser run attributed to Phase 7.1.
- No confirmed unresolved functional blocker to database planning was identified. Missing production identity, server authorization, real persistence and cross-device behavior are implementation scope. Browser interrupted-revision recovery and legacy import coverage remain deferred.

## Proposed sequence and gates

| Step | Scope | Completion gate |
| --- | --- | --- |
| Phase 7.2 | Logical model, relationship constraints, authorization query paths, indexes and deletion/retention design | Approve schema decisions and verify workflow invariants, duplicate protections and revocation semantics on paper. |
| Phase 7.3 | Initialize Laravel, configure local MySQL, API health and the automated test baseline | Reproducible setup, read-only MySQL connectivity, and an isolated health test. See the [environment report](backend-environment-setup.md). |
| Phase 7.3.1 | Consolidate Next.js and Laravel under the original frontend Git repository | Application files and Git history preserved, both runtimes verified from their new paths, and the original backend retained. |
| Identity and workspace | Server sessions, CSRF, signup/login/logout, current user, workspace invitations, membership and policies | Session renewal, correct logout, throttling, foreign workspace denial and revocation validated through real HTTP requests. |
| Projects and tasks | Scoped projects and membership, tasks and multiple assignees, statuses, activity and derived progress | Atomic assignments, no stale overwrites and consistent visibility after membership changes. |
| Evidence and reviews | Submission attempts, file validation and private delivery, feedback and review state | Concurrent attempts remain unique, a submission has at most one review, evidence never crosses peer boundaries, and forced failure leaves consistent metadata and cleanup state. |
| Collaboration and projections | Channels, announcements, resources, notification/read state, calendar and dashboards | Correct recipients, counts and dates with scoped filtering and pagination. File delivery remains authorized after access changes. |
| API-backed frontend verification | Feature service adapters, cookie/session integration, cross-device refresh and regression testing | Reuse the isolated Edge flows with API data. Validate production origin routing, activity, failure UX and exact authorized download content. |

## Decisions and risks

| Decision | Recommendation and residual risk |
| --- | --- |
| Deployment and versions | Prefer one HTTPS origin routed to the two applications. Confirm hosting, PHP/Laravel/MySQL supported versions, development hostname/ports and session expiry before setup. A split-site deployment would need a revised authentication plan. |
| Teacher onboarding and privacy | Preserve role behavior for local testing. Decide whether teachers self-register or require institutional approval before real deployment. Confirm which roster identity fields members may see. |
| Invitations | Preserve code joining. Decide expiration/rotation and revocation behavior. Rate-limit attempts and avoid revealing invite existence beyond the join workflow. |
| Dates and IDs | Select a course/workspace timezone or one institutional timezone for comparing calendar dates. Decide key strategy and collation for normalized email, invite codes and idempotency keys in Phase 7.2. |
| Parallel writes | Design consistent lock order and database constraints. Test under MySQL using concurrent requests. Coordinate task/project deletion with uploads, assignment revocation and review to prevent partial metadata or stale access. |
| Files and retention | Choose private disk, quotas, content validation, cleanup schedule, hard/soft deletion semantics, and institutional retention for student work. A DB rollback alone cannot remove an uploaded object. Agree on object cleanup and retry behavior. |
| Lost acknowledgments | Store durable request receipts for retryable creates and evidence submission. Decide expiry and caps. A lost response must not permit creation of another task or attempt without an intentional separate request. |
| Notice semantics and synchronization | Preserve existing derived behavior initially. Decide whether notifications must remain visible after source changes or revocation. Start with refresh/refetch and polling only when useful. Avoid claiming realtime behavior without a delivery design. |
| Local-data transition | Maintain demo/test seed isolation. Leave local accounts, records and files untouched. A genuine user-data import requires separate approval and migration design, including identity proof, validation, dry-run, orphan handling and retention. |

**Current checkpoint:** Phase 7.3.1 is complete. Next.js in `frontend/` and Laravel in `backend/` use the original frontend Git repository. The original Laravel directory is retained. Frontend lint, production build, 43 integration checks and 8 integrity checks passed. Laravel health returned HTTP 200, all 3 tests passed, and the read-only MySQL probe confirmed the existing database and dedicated account. Phase 7.4 migrations await approval.

The local recovery checkpoint under `artifacts/recovery/phase-7.3.1/` contains the verified frontend Git bundle and pre-move tracked files, including the pending documentation edits. Laravel's former repository had no commits. Its original directory remains available for recovery, including its ignored local configuration.

Phase 7.4 migration files, Eloquent models, development fixtures and the guarded MySQL suite are implemented. The approved development migrations were applied and verified using the existing restricted runtime account. See the [development migration record](phase-7.4-development-migration.md) for the recovery checkpoint, verification, and temporary account cleanup status.

The Phase 7.4 isolated MySQL lifecycle and integrity test passed with 78 assertions and returned `sthapna_test` to empty. Development has all six migrations recorded and zero seeded rows. The retired migration account was verified to be rejected, its local password was cleared, and the runtime connection still passes verification.

Phase 7.5 adds [first-party authentication](backend-authentication.md) with Sanctum 4.5, database sessions, student registration, and workspace authorization foundations. The existing frontend authentication remains in place until frontend integration. Teacher provisioning and the production HTTPS deployment still need operational decisions.

Phase 7.5 verification passed. The guarded MySQL suite passed 144 assertions, including real loopback HTTP, and returned the isolated schema to empty. The ordinary Laravel suite passed three tests with six assertions. Phase 7.6 awaits approval.

Phase 7.6 implemented the [workspace, invitation and membership API](backend-workspaces.md). The isolated MySQL lifecycle and authenticated HTTP suite passed 190 assertions. It includes concurrent duplicate joins, mutation rollback and retry, invitation expiration, scoped membership cleanup and historical submission retention. The schema returned to empty. The standard Laravel suite passed three tests with six assertions. Frontend integration and physical file cleanup remain deferred. Phase 7.7 awaits approval.

The approved [workspace access extension](workspace-access-extension.md) adds a seventh migration and brings the application schema to 21 tables. Isolated MySQL verification passed 227 assertions, including a populated Phase 7.4 upgrade and competing owner/administrator approvals. The isolated schema returned to empty. The seventh migration was applied to `sthapna_db` and verified through the restricted runtime account. MySQL rejected the retired migration account, its local password was cleared, and the runtime account still passes verification. Phase 7.6 is complete. Phase 7.7 awaits approval, and the workspace frontend remains scheduled for Phase 8.

Phase 7.7 implemented the [project management API](backend-projects.md) with owner-only mutations, scoped project visibility, versioned membership management and task-derived progress. The isolated MySQL and authenticated HTTP suite passed 267 assertions, including competing membership writes and authentication, workspace and integrity regressions. It returned the test schema to empty. The normal Laravel suite passed three tests with six assertions. Phase 7.8 awaits approval.

Phase 7.8 implemented the [task and assignment API](backend-tasks.md), including status-only writes for current assignees, Phnom Penh deadline filters, authorized summaries and shared activity. The isolated MySQL and HTTP suite passed 311 assertions, including competing status requests, rollback, revocation, historical record retention and project progress. It returned the test schema to empty. The standard Laravel suite passed three tests with six assertions. No schema changes were required. Phase 7.9 awaits approval.

Phase 7.9 implemented the [academic submissions and reviews API](backend-academic.md). The isolated MySQL and authenticated HTTP suite passed 393 assertions, including private evidence and feedback, concurrent attempts and decisions, storage recovery, replay cleanup, activity counts, and queued submission denial after task deletion. The suite returned the test database and isolated evidence directory to clean states. The standard Laravel suite passed three tests with six assertions. Scheduler deployment and frontend integration remain pending.

Phase 7.10 implemented the [channels and announcements API](backend-channels.md). It initializes the three existing default channels, provides owner-managed announcements and member discussions, and preserves reply references with redacted message tombstones. The isolated MySQL and authenticated HTTP suite passed 451 assertions, including pin ordering, cursor validation, membership revocation, rollback, and concurrent versioned edits, plus all earlier API and schema regressions. It returned the test schema to empty. The standard Laravel suite passed three tests with six assertions. No schema migration was required. Notification delivery, live transport and frontend integration remain deferred. Phase 7.11 awaits approval.
