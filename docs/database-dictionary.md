# Phase 7.2 data dictionary

The six Phase 7.4 migration groups implement the original 20 tables. The Phase 7.6 workspace access migration extends three tables and adds one, for **21 application tables**. Laravel's migration ledger is counted separately. The unapplied Laravel starter password-reset, cache and queue tables were omitted.

- `ID` = `BIGINT UNSIGNED`. A sole numeric primary key named `id` auto-increments. Other identifiers are supplied references.
- `DT` = `DATETIME(6)` in UTC. `now` = database default `CURRENT_TIMESTAMP(6)` on insert. Services explicitly update `updated_at`. `VER` = `BIGINT UNSIGNED` with version increments in the same mutation. `BOOLEAN` uses MySQL's boolean representation.
- `?` marks a nullable column with default NULL. Other columns are NOT NULL and have no default unless listed. `PK`, `UQ`, `IX`, and `FK` denote primary key, unique constraint, index, and foreign key. FK updates use RESTRICT. FK deletion behavior is stated for every reference. Include the indicated FK support indexes and reuse a compatible left prefix where available.
- `binary` machine text uses an appropriate binary collation. Normalized email uses a binary utf8mb4 collation. Users' display data uses the database text collation.
- Cardinality is shown in the [ERD](database-erd.md) and enforced by a non-null FK on the child where applicable, with unique keys for one-to-one edges. Service-created required children and conditional relationships are marked in the rules below.

## `users`

Account identity.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `name` | `VARCHAR(100)` |
| `email` | `VARCHAR(254) normalized,binary` |
| `password` | `VARCHAR(255)` |
| `global_role` | `ENUM('teacher','student')` |
| `disabled_at` | `DT ?` |
| `created_at` | `DT now` |
| `updated_at` | `DT now` |

UQ(email). Role is global. Email validation and teacher onboarding belong to Laravel. Hard delete is restricted by authored or owned records. Suspension revokes sessions.

## `sessions`

Laravel database sessions.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `VARCHAR(255) PK,binary` |
| `user_id` | `ID ?` |
| `ip_address` | `VARCHAR(45) ?` |
| `user_agent` | `TEXT ?` |
| `payload` | `LONGTEXT` |
| `last_activity` | `BIGINT UNSIGNED` |

FK(user_id → users.id) CASCADE. IX(user_id), IX(last_activity). Null user allows pre-auth/CSRF session state. Invalidate on logout or suspension and prune expired sessions. Treat payload and metadata as private. last_activity is Unix seconds.

## `workspaces`

Workspace and owner reference.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `owner_user_id` | `ID` |
| `visibility` | `ENUM('private','public') DEFAULT 'private'` |
| `name` | `VARCHAR(60)` |
| `description` | `VARCHAR(300) ''` |
| `version` | `VER 1` |
| `created_at` | `DT now` |
| `updated_at` | `DT now` |

FK(owner_user_id → users.id) RESTRICT. IX(owner_user_id). Name 3–60 after trimming. Service verifies teacher ownership and creates the owner's membership, invitation and channels in one transaction.

IX(visibility,id) supports public discovery. Existing workspaces receive private visibility. Only the owner can change visibility.

## `workspace_memberships`

Active workspace admission.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `workspace_id` | `ID` |
| `user_id` | `ID` |
| `joined_at` | `DT now` |
| `designation` | `ENUM('member','administrator') DEFAULT 'member'` |

FK(workspace_id → workspaces.id) CASCADE. FK(user_id → users.id) RESTRICT. UQ(workspace_id,user_id). IX(user_id,workspace_id). Owner membership is derived from workspace ownership and cannot leave or be removed. Keep this table active-only.

Existing memberships retain their access and default to ordinary designation. Only the owner can change designation.

## `workspace_invitations`

Current workspace join credential.

| Column | MySQL type and attributes |
| --- | --- |
| `workspace_id` | `ID PK` |
| `code_lookup` | `BINARY(32) binary` |
| `encrypted_code` | `TEXT` |
| `link_lookup` | `BINARY(32) ?` |
| `encrypted_link` | `TEXT ?` |
| `created_at` | `DT now` |
| `expires_at` | `DT ?` |
| `revoked_at` | `DT ?` |

FK(workspace_id → workspaces.id) CASCADE. UQ(code_lookup). Indexed keyed digest supports lookup; Laravel validates code shape, expiry and revocation before admission and restricts decrypted display to the owner.

UQ(link_lookup). Administrators may manage and read credentials as delegated by the owner. Old codes survive upgrade, with link fields populated at rotation. Code and link share the invitation's expiry and revocation.

## `workspace_join_requests`

Application and decision history separate from active membership.

| Column | Type and constraint |
| --- | --- |
| `id` | ID PK |
| `workspace_id` | ID FK to workspaces, CASCADE |
| `applicant_user_id` | ID FK to users, RESTRICT |
| `decided_by_user_id` | ID ? FK to users, RESTRICT |
| `method` | ENUM('code','link') |
| `status` | ENUM('pending','approved','rejected','cancelled') DEFAULT 'pending' |
| `pending_marker` | Stored generated nullable unsigned tinyint, 1 for pending and NULL otherwise |
| `created_at` | DT now |
| `decided_at` | DT ? |

UQ(workspace_id,applicant_user_id,pending_marker) permits only one pending request and preserves multiple resolved records. IX(workspace_id,status,id), IX(applicant_user_id,id). A check requires no decision actor/time for pending rows and both values for resolved rows. The service handles active-account eligibility, review permissions, and admission within a workspace lock.

## `projects`

Project content and explicit project lifecycle.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `workspace_id` | `ID` |
| `name` | `VARCHAR(100)` |
| `description` | `VARCHAR(200) ''` |
| `status` | `ENUM('pending','in_progress','completed') 'pending'` |
| `start_date` | `DATE ?` |
| `due_date` | `DATE ?` |
| `version` | `VER 1` |
| `created_at` | `DT now` |
| `updated_at` | `DT now` |

FK(workspace_id → workspaces.id) CASCADE. UQ(workspace_id,id) for scoped reference. IX(workspace_id,status,id). CHECK date order when both dates exist. Name 3–100 and description up to 200. Progress is derived.

## `project_memberships`

Active project admission for a workspace member.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `workspace_id` | `ID` |
| `project_id` | `ID` |
| `user_id` | `ID` |
| `joined_at` | `DT now` |

FK(workspace_id,project_id → projects.workspace_id,id) CASCADE. FK(workspace_id,user_id → workspace_memberships.workspace_id,user_id) RESTRICT. UQ(project_id,user_id). IX(workspace_id,project_id), IX(workspace_id,user_id). Service removes assignments before removing membership.

## `tasks`

Task execution and date-only work schedule.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `project_id` | `ID` |
| `created_by_user_id` | `ID` |
| `title` | `VARCHAR(100)` |
| `description` | `VARCHAR(500) ''` |
| `status` | `ENUM('pending','in_progress','completed') 'pending'` |
| `priority` | `ENUM('low','medium','high') 'medium'` |
| `start_date` | `DATE ?` |
| `due_date` | `DATE ?` |
| `version` | `VER 1` |
| `created_at` | `DT now` |
| `updated_at` | `DT now` |

FK(project_id → projects.id) CASCADE. FK(created_by_user_id → users.id) RESTRICT. UQ(project_id,id). IX(project_id,status,id), IX(project_id,due_date,id), IX(created_by_user_id). CHECK date order. Laravel validates title 3–100 and prevents changing project after create.

## `task_assignments`

Current task-to-user assignment.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `project_id` | `ID` |
| `task_id` | `ID` |
| `user_id` | `ID` |
| `assigned_by_user_id` | `ID` |
| `assigned_at` | `DT now` |

FK(project_id,task_id → tasks.project_id,id) CASCADE. FK(project_id,user_id → project_memberships.project_id,user_id) RESTRICT. FK(assigned_by_user_id → users.id) RESTRICT. UQ(task_id,user_id), IX(project_id,task_id), IX(project_id,user_id), IX(user_id,task_id), IX(assigned_by_user_id). No assignment rows is valid. Laravel rejects assigning the workspace owner.

## `submissions`

Append-only submission attempt.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `task_id` | `ID` |
| `submitted_by_user_id` | `ID` |
| `attempt_number` | `INT UNSIGNED` |
| `notes` | `VARCHAR(2000) ''` |
| `submitted_at` | `DT now` |

FK(task_id → tasks.id) CASCADE. FK(submitted_by_user_id → users.id) RESTRICT. UQ(task_id,submitted_by_user_id,attempt_number). IX(task_id,submitted_at,id), IX(submitted_by_user_id,submitted_at,id). CHECK attempt_number >= 1. Status comes from the review relation. Author is retained after membership removal.

## `submission_links`

Ordered external links for one attempt.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `submission_id` | `ID` |
| `position` | `TINYINT UNSIGNED` |
| `url` | `VARCHAR(2048)` |
| `url_digest` | `BINARY(32) binary` |

FK(submission_id → submissions.id) CASCADE. UQ(submission_id,position), UQ(submission_id,url_digest). CHECK position between 1 and 5. Digest is over the accepted canonical URL. Validate HTTP/HTTPS, length, duplicate equivalence and reject embedded credentials.

## `files`

Private file registry and retryable cleanup state.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `storage_key` | `VARCHAR(160) binary` |
| `original_name` | `VARCHAR(255)` |
| `media_type` | `VARCHAR(127) ?` |
| `size_bytes` | `INT UNSIGNED` |
| `sha256` | `BINARY(32) binary` |
| `state` | `ENUM('staged','ready','purge_pending') 'staged'` |
| `cleanup_after` | `DT ?` |
| `created_at` | `DT now` |
| `updated_at` | `DT now` |

UQ(storage_key), IX(state,cleanup_after,id). CHECK size_bytes between 1 and 10485760. Holds no file bytes. Storage key is server-generated and immutable. Only ready files with a live authorized reference are downloadable. Service enforces exclusive attachment or resource ownership and stage/purge transitions.

## `submission_attachments`

Ordered attachment-to-attempt binding.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `submission_id` | `ID` |
| `file_id` | `ID` |
| `position` | `TINYINT UNSIGNED` |

FK(submission_id → submissions.id) CASCADE. FK(file_id → files.id) RESTRICT. UQ(submission_id,position), UQ(file_id). CHECK position between 1 and 5. Service checks cross-table file exclusivity and aggregate 25 MiB limit.

## `reviews`

One teacher decision for an attempt.

| Column | MySQL type and attributes |
| --- | --- |
| `submission_id` | `ID PK` |
| `reviewed_by_user_id` | `ID` |
| `decision` | `ENUM('approved','revision_required')` |
| `feedback` | `VARCHAR(2000) ''` |
| `reviewed_at` | `DT now` |

FK(submission_id → submissions.id) CASCADE. FK(reviewed_by_user_id → users.id) RESTRICT. IX(reviewed_by_user_id,reviewed_at), IX(decision,reviewed_at,submission_id). CHECK revision_required needs nonblank trimmed feedback. Laravel normalizes whitespace and denies self-review and repeat review.

## `channels`

Fixed contextual workspace channel.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `workspace_id` | `ID` |
| `channel_key` | `ENUM('announcements','general','questions-and-help')` |

FK(workspace_id → workspaces.id) CASCADE. UQ(workspace_id,channel_key). Service seeds exactly the three approved keys.

## `channel_posts`

Announcement, discussion message, or discussion tombstone.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `channel_id` | `ID` |
| `author_user_id` | `ID` |
| `reply_to_post_id` | `ID ?` |
| `title` | `VARCHAR(100) ?` |
| `body` | `VARCHAR(2000)` |
| `pinned` | `BOOLEAN false` |
| `version` | `VER 1` |
| `created_at` | `DT now` |
| `edited_at` | `DT ?` |
| `deleted_at` | `DT ?` |

FK(channel_id → channels.id) CASCADE. FK(author_user_id → users.id) RESTRICT. FK(channel_id,reply_to_post_id → channel_posts.channel_id,id) RESTRICT. UQ(channel_id,id). IX(channel_id,reply_to_post_id), IX(channel_id,created_at,id), IX(author_user_id). Laravel checks channel-specific title, body, pinning and live reply rules. Clear reply pointers before deleting a channel graph.

## `resources`

Workspace resource link or private file reference.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `workspace_id` | `ID` |
| `author_user_id` | `ID` |
| `category` | `ENUM('brief','guidelines','reference')` |
| `kind` | `ENUM('file','link')` |
| `title` | `VARCHAR(100)` |
| `file_id` | `ID ?` |
| `url` | `VARCHAR(2048) ?` |
| `version` | `VER 1` |
| `created_at` | `DT now` |
| `updated_at` | `DT now` |

FK(workspace_id → workspaces.id) CASCADE. FK(author_user_id → users.id) RESTRICT. FK(file_id → files.id) RESTRICT. UQ(file_id) for non-null bindings, IX(workspace_id,category,created_at,id), IX(author_user_id). Laravel requires exactly the field matching kind, checks title/URL/allowlist, and enforces file exclusivity and lifecycle.

## `task_activities`

Append-only shared task event.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `task_id` | `ID` |
| `actor_user_id` | `ID` |
| `event_type` | `VARCHAR(48) binary` |
| `changes` | `JSON` |
| `occurred_at` | `DT now` |

FK(task_id → tasks.id) CASCADE. FK(actor_user_id → users.id) RESTRICT. IX(task_id,occurred_at,id), IX(task_id,event_type,occurred_at,id), IX(actor_user_id). Changes are normalized arrays of allowlisted previous/new values. Creation, submission and review events use an empty array. Event names and per-type shapes come from taskActivityValidation.js. Do not store evidence, decisions or feedback here.

## `notification_reads`

Recipient read state for a derived notice.

| Column | MySQL type and attributes |
| --- | --- |
| `user_id` | `ID PK(part)` |
| `workspace_id` | `ID PK(part)` |
| `notice_key` | `BINARY(32) PK(part),binary` |
| `read_at` | `DT now` |

PK(user_id,workspace_id,notice_key). FK(user_id → users.id) CASCADE. FK(workspace_id → workspaces.id) CASCADE. IX(workspace_id,user_id). Laravel recomputes recipient visibility before upserting a read. A derived event has no persisted parent notice. Revocation hides eligible sources and retains read markers.

## `mutation_receipts`

Committed write identity and lookup for safe retries.

| Column | MySQL type and attributes |
| --- | --- |
| `id` | `ID PK` |
| `actor_user_id` | `ID` |
| `scope_key` | `VARCHAR(191) binary` |
| `idempotency_key` | `VARCHAR(128) binary` |
| `request_digest` | `BINARY(32) binary` |
| `result_kind` | `VARCHAR(48) binary` |
| `result_id` | `ID ?` |
| `response_status` | `SMALLINT UNSIGNED` |
| `created_at` | `DT now` |
| `expires_at` | `DT` |

FK(actor_user_id → users.id) CASCADE. UQ(actor_user_id,scope_key,idempotency_key). IX(expires_at). Scope includes operation and canonical parent identifiers. Result is an opaque pointer and status, with no payload or dangling domain FK. Replay rechecks current policy and returns only permitted data.
