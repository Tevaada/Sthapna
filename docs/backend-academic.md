# Phase 7.9 academic submissions and reviews

All routes are relative to `/api/v1/workspaces/{workspace}`. Use the [first-party cookie and CSRF contract](backend-authentication.md). All identifiers are opaque strings.

| Method and path | Contract |
| --- | --- |
| GET /assignments | Current assignee's paginated tasks. Optional `q` (task title), `project` and `category`. Summary counts the searched/project-scoped collection before the category filter. |
| GET /assignments/{task} | Current assignee's task details, execution status, category, task version and latest attempt reference. |
| GET /reviews | Teacher owner queue. Search task title or author name using `q`, and optionally filter by `project` or `category`. Returns category counts and limited attempt metadata without evidence. |
| GET /tasks/{task}/submissions | Paginated authorized history, newest first. Optional `author` narrows to previous attempts by the relevant submitter. |
| POST /tasks/{task}/submissions | Creates an immutable attempt for the current assignee. JSON supports notes and links. Multipart additionally accepts `attachments[]` and repeated `links[]`. Returns 201. |
| GET /tasks/{task}/submissions/{submission} | Authorized evidence and review details. |
| POST /tasks/{task}/submissions/{submission}/review | Teacher owner saves one decision, with mandatory feedback for revision. Returns the updated attempt. |
| GET /tasks/{task}/submissions/{submission}/attachments/{attachment}/download | Authorized attachment-only response after size and digest verification. |

Assignment categories are `upcoming`, `overdue`, `pending`, `revision`, and `completed`. The author's latest attempt takes precedence. Without an attempt, a completed task is completed, a past due date is overdue, and other work is upcoming. Date comparisons use Asia/Phnom_Penh. Review categories are `pending`, `approved` and `revision`. Responses use `submitted`, `approved` and `revision_required` for attempt status. Attempts increment independently per task and author. Later attempts are new records, including after a decision on an earlier attempt.

Submissions require at least one evidence type. Notes and review feedback are capped at 2,000 characters. Up to five distinct HTTP/HTTPS links, each up to 2,048 characters, are stored without fetching them. Embedded credentials are rejected. Up to five files may be uploaded, each at most 10 MiB and a combined maximum of 25 MiB. Filenames are at most 255 characters. Extensions are PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT, CSV, PNG, JPG/JPEG, WEBP, ZIP, JS/JSX, TS/TSX, HTML, CSS, JSON, PHP, SQL and MD. Server-side MIME validation is independent of reported upload metadata. For example, plain text renamed to PNG is rejected. Uploads are served as opaque attachments with `nosniff`.

Writes require `Idempotency-Key` and the current task version as quoted `If-Match`. The receipt uses normalized evidence metadata and file content digests. Replays return the same authorized attempt; changed input on the same key yields 409. Receipts are replayable for 24 hours. If the initial response is lost, retry with the same key, task version and evidence. After the replay window, reconcile against submission history before creating another attempt. A new key may create a new attempt, while a second decision on an already-reviewed attempt returns 409. Stale versions return 412, missing versions 428, and validation failures 422. Access failures return 401, 403 or a scoped 404. The task and workspace rows are rechecked when committing, and downloads verify current access before reading bytes.

Only the teacher owner can review. Current assignees see only their own evidence and feedback, including on co-assigned tasks. The teacher owner can still access historical evidence after its author loses membership or assignment. Shared activity stores only actor, timestamp and event type for submission and review events. Reviews do not mutate task execution status or project progress.

## Private storage lifecycle

The reusable evidence service uses a dedicated local disk without URL serving, opaque generated paths, and database metadata with byte length and SHA-256. It records a leased staged row before copying any bytes. Uploads are verified before a locked DB transaction binds files, creates the attempt and activity, and commits the receipt. Failed/replayed staging is discarded only when the file is still staged and unbound. If the commit outcome or cleanup cannot be verified, the registry remains available for reconciliation.

The hourly `evidence:prune` command can clean expired staged rows and detached files marked `purge_pending`. It checks state and bindings under a file-row lock and leaves records in place on deletion failure. Deployment must run Laravel's scheduler and set PHP/web server limits to support the declared upload sizes, allowing multipart overhead. The private disk requires proper filesystem permissions and backup/retention. This implementation validates file signatures via MIME detection and enforces integrity, but does not perform antivirus scanning, deeply inspect Office or ZIP contents, or provide object storage integration. Distributed deployments need shared private storage and an agreed cleanup/retention policy. Notification delivery and Phase 8 frontend integration remain deferred.

Downloads verify and buffer at most 10 MiB while the workspace is locked, then release the lock before sending the response. Revocation blocks later reads and cannot retract bytes already authorized for delivery. The HTTP test server explicitly binds `EVIDENCE_TEST_ROOT` to its isolated artifact directory. Testing has no fallback to the development evidence disk.
