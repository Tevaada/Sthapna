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
| Phase 7.3 | Initialize the sibling Laravel project, configure local/test MySQL, API health and the automated test baseline | Reproducible setup, read-only MySQL connectivity, and an isolated health test. See the [environment preflight](backend-environment-setup.md). |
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

**Current checkpoint:** Phase 7.2 database design was approved for setup. Laravel 13.49.0, local API health and the isolated test suite are verified. Phase 7.3 still requires the dedicated MySQL account and a successful read-only application connection before Phase 7.4 approval.
