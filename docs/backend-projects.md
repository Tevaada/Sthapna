# Phase 7.7 project API

Paths below are under `/api/v1/workspaces/{workspace}`. Use a first-party session and the [authentication contract](backend-authentication.md) for CSRF. Workspace IDs, project IDs and user IDs are opaque strings.

| Method and path | Contract |
| --- | --- |
| GET /projects | Paginated authorized projects, 20 per page, ordered by ID. Optional name substring `q` and exact `status`. |
| POST /projects | Owner creates a project. Returns 201 and the project resource. |
| GET /projects/{project} | Owner or current project member can read the project. |
| PATCH /projects/{project} | Owner updates supplied fields. Returns the current project and version. |
| DELETE /projects/{project} | Owner deletes the project. Returns 204. |
| GET /projects/{project}/memberships | Owner reads the paginated project roster. |
| GET /projects/{project}/eligible-members | Owner reads the paginated list of active workspace accounts eligible to join the project. Excludes the workspace owner and existing project members. |
| PUT /projects/{project}/memberships/{user} | Owner admits an eligible workspace account. Returns 204. Re-adding a current member is a no-op with the current version. |
| DELETE /projects/{project}/memberships/{user} | Owner removes a scoped project member. Returns 204. |

Create requires a trimmed `name` of 3–100 characters. Optional fields are `description` up to 200 characters, `status` of `pending`, `in_progress`, or `completed`, and nullable `startDate` and `dueDate` in YYYY-MM-DD format. Status defaults to pending. Updates validate the resulting date range, including omitted fields from the stored project. Project workspace and progress cannot be assigned through this API.

Project objects include the input fields, ID, workspace ID, version, member count, timestamps, progress and task summary. Progress uses all execution tasks in the project, as in the frontend contract. It is zero for an empty project and otherwise the floored percentage of completed tasks. Project execution status remains independent of the percentage and of submissions or reviews. Roster and candidate projections omit emails and private account fields. Single resources use `data`. Lists include pagination.

The teacher owner manages projects. Delegated workspace administrators gain project visibility only from project membership and have no project management or roster-management rights. An absent or foreign project yields 404. A visible but forbidden management action yields 403. Missing sessions return 401.

All mutations require `Idempotency-Key`. Changes to existing projects require the current version in a quoted `If-Match`. Missing or stale versions yield 428 or 412. Invalid input yields 422. Reusing a key with different validated input yields 409. Successful matching replay uses the existing receipt window and rechecks the caller's workspace ownership. Metadata and membership edits increment project version on effective changes. Writes serialize using the same workspace lock as membership revocation, with project rows locked under that scope.

Project member removal deletes active assignments and project membership in one transaction. It records assignment-removal activity and preserves earlier submissions, reviews and activity. Whole-project deletion cascades dependent records, first scheduling private attachment records for purge. Physical object removal remains for the storage phase. No new tables or columns are required.
