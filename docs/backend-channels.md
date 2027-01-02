# Phase 7.10 channels and announcements API

Routes are relative to `/api/v1/workspaces/{workspace}/channels`. Use the [first-party session and CSRF contract](backend-authentication.md). Channel URL keys are `announcements`, `general`, and `questions-and-help`. They are also the public channel IDs. Post IDs are opaque strings.

| Method and path | Behavior |
| --- | --- |
| GET / | Lists the three default channels with their display names and publish permissions. |
| GET /{channel} | Returns channel details and the caller's `canPublish` flag. |
| GET /{channel}/posts | Returns up to 30 posts and a nullable `nextCursor`. Accepts `q` and `cursor`. |
| GET /{channel}/posts/{post} | Returns one post or a discussion tombstone. |
| POST /{channel}/posts | Creates a post and returns 201. |
| PATCH /{channel}/posts/{post} | Edits content or sets an announcement's `pinned` flag. Returns the current post. |
| DELETE /{channel}/posts/{post} | Deletes an announcement or redacts a discussion message. Returns 204. |

An active workspace membership is required, including for public workspaces. The owner alone manages announcements. Members, including delegated administrators, can post and reply in discussions and change their own discussion messages. Owners have the same authorship restriction in discussions.

New workspaces get their default channels in the creation transaction. Existing workspaces initialize missing channels on first authorized API access under the workspace lock. Existing channel rows and posts are retained. No schema migration is needed.

Posts accept plain text. Body is required on creation and limited to 2,000 characters. Announcement titles are required on creation and limited to 100 characters. Blank required text is rejected after trimming. Announcements can supply `pinned`; discussions can supply `replyTo` on creation. The target must be a live post in the same channel. Deleting a discussion message erases its body and its own outgoing reply pointer. Replies pointing to it retain the ID and return `replyToDeleted: true`. Deleted bodies are excluded from search and never returned.

Discussion pages are newest first by creation timestamp and ID. Clients can reverse each page when rendering a chronological feed. Announcements put pinned items first, then use the same timestamp and ID ordering. Search matches literal text in titles and bodies within the selected channel. Continue loading with the same channel and search query. Restart pagination when the search changes or when a pin/unpin changes announcement order. The cursor is a position in a live feed, rather than a frozen snapshot.

Send `Idempotency-Key` for writes. Edits and deletes also require quoted `If-Match` using the post's `version`. A stale version returns 412. A changed request using the same key returns 409. Successful retries do not create another post. The transaction rechecks workspace access, scope, ownership and version before writing and saves the receipt with the mutation. Retries return the current representation when it still exists and the caller retains access.

Published announcements retain a post ID, workspace and channel, author ID, title and creation timestamp. These fields support a future inbox projection that excludes the publisher and respects membership join time. Deleted announcements are removed from that projection. Edits and pin changes preserve the original publication time. Notifications and live transport are deferred. Until then, clients can refresh or poll the API and use cursors to load older history.
