# Phase 7.8 task and assignment API

Routes are under `/api/v1/workspaces/{workspace}`. The [authentication contract](backend-authentication.md) applies to cookies and CSRF. IDs are opaque strings.

| Method and path | Contract |
| --- | --- |
| GET /tasks | Paginated authorized tasks, with academic date and a summary calculated before display filters. |
| POST /tasks | Owner creates a task with an immutable `projectId` and optional initial assignees. Returns 201. |
| GET /tasks/{task} | Owner or current assigned project member receives the task. |
| PATCH /tasks/{task} | Owner edits supplied fields, with optional assignee replacement in the same write. |
| DELETE /tasks/{task} | Owner deletes the task. Returns 204. |
| PATCH /tasks/{task}/status | Owner or current assigned project member sends only the execution `status`. |
| GET /projects/{project}/eligible-task-assignees | Owner retrieves eligible active project members. |
| GET /tasks/{task}/assignees | Owner retrieves the assignment roster. Task readers can see display-name assignee projections in task details. |
| PUT /tasks/{task}/assignees | Owner replaces the assignee set using `assigneeIds`. An empty array removes all. |
| PUT or DELETE /tasks/{task}/assignees/{user} | Owner adds or removes one assignee without changing the others. Returns the updated task. |
| GET /tasks/{task}/activities | Task reader retrieves paginated shared history, newest first. No submission or review payloads are included. |

Create requires a title of 3–100 characters. Description is optional up to 500 characters. Status values are `pending`, `in_progress`, and `completed`, defaulting to pending. Priority values are `low`, `medium`, and `high`, defaulting to medium. Dates are nullable YYYY-MM-DD values and the effective due date must be on or after the start date. Omitted assignees in an edit preserve current assignments. Repeated IDs are canonicalized to one assignment. Newly assigned users must be active members of the exact project and cannot be the workspace owner.

List filters include `q` (title or description substring), `project`, `status`, `priority`, `mine`, and `deadline`. Deadlines are classified as `overdue`, `due_today`, `due_soon` (one to three days), `upcoming` (more than three days), `no_deadline`, or `completed`. All use the Asia/Phnom_Penh calendar date. Supported sorts are `default`, `newest`, `oldest`, `due_date`, `priority`, `title_asc`, and `title_desc`, with ID as a stable tie-breaker. Title ordering follows the database collation. Due-date sorting places missing dates last. Pages hold 20 rows; summaries count the full authorized collection. Project progress dynamically reflects completion using the existing project API, without persisting derived counters.

Writes require `Idempotency-Key`. Mutations on existing tasks also require quoted `If-Match`. Missing versions return 428 and stale versions return 412. Invalid inputs or assignees return 422, while reuse of a key with changed input returns 409. Missing sessions return 401; inaccessible or cross-workspace tasks return 404; forbidden actions on a visible task return 403. Workspaces are locked first within the scoped mutation, then tasks. Authorization is rechecked before post-write representations or receipt replays are returned.

Creation, metadata, priority, deadline, status and membership changes record activity only when applicable. Removing assignees keeps their submissions, reviews and prior activity. Task deletion cascades its history and schedules associated private files for purge. This phase adds no submission, review or notification APIs.
