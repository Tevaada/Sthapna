# Phase 7.2 entity relationship diagram

This diagram shows the key columns and cardinalities of the 21 application tables. Composite keys and optional/default fields are documented in the [data dictionary](database-dictionary.md). Each workspace gets one invitation and the three baseline channels in its creation transaction. Two file relationships are shown separately. Each ready file belongs to exactly one attachment or one resource, enforced in the service.

```mermaid
erDiagram
    USERS |o..o{ SESSIONS : authenticates
    USERS ||..o{ WORKSPACES : owns
    USERS ||..o{ WORKSPACE_MEMBERSHIPS : joins
    WORKSPACES ||..|{ WORKSPACE_MEMBERSHIPS : contains
    WORKSPACES ||--|| WORKSPACE_INVITATIONS : has
    WORKSPACES ||..o{ WORKSPACE_JOIN_REQUESTS : receives
    USERS ||..o{ WORKSPACE_JOIN_REQUESTS : applies
    USERS |o..o{ WORKSPACE_JOIN_REQUESTS : decides
    WORKSPACES ||..o{ PROJECTS : contains
    PROJECTS ||..o{ PROJECT_MEMBERSHIPS : admits
    WORKSPACE_MEMBERSHIPS ||..o{ PROJECT_MEMBERSHIPS : qualifies
    PROJECTS ||..o{ TASKS : contains
    TASKS ||..o{ TASK_ASSIGNMENTS : has
    PROJECT_MEMBERSHIPS ||..o{ TASK_ASSIGNMENTS : qualifies
    USERS ||..o{ TASK_ASSIGNMENTS : assigns
    USERS ||..o{ TASKS : creates
    TASKS ||..o{ SUBMISSIONS : receives
    USERS ||..o{ SUBMISSIONS : submits
    SUBMISSIONS ||..o{ SUBMISSION_LINKS : includes
    SUBMISSIONS ||..o{ SUBMISSION_ATTACHMENTS : includes
    FILES ||..o| SUBMISSION_ATTACHMENTS : stores
    SUBMISSIONS ||--o| REVIEWS : receives
    USERS ||..o{ REVIEWS : decides
    WORKSPACES ||..|{ CHANNELS : contains
    CHANNELS ||..o{ CHANNEL_POSTS : contains
    USERS ||..o{ CHANNEL_POSTS : authors
    CHANNEL_POSTS |o..o{ CHANNEL_POSTS : parent_of
    WORKSPACES ||..o{ RESOURCES : shares
    USERS ||..o{ RESOURCES : authors
    FILES |o..o| RESOURCES : stores
    TASKS ||..o{ TASK_ACTIVITIES : records
    USERS ||..o{ TASK_ACTIVITIES : acts
    USERS ||--o{ NOTIFICATION_READS : reads
    WORKSPACES ||--o{ NOTIFICATION_READS : scopes
    USERS ||..o{ MUTATION_RECEIPTS : issues

    USERS {
        bigint id PK
        varchar email UK
        varchar password
        varchar global_role
    }
    SESSIONS {
        varchar id PK
        bigint user_id FK
        bigint last_activity
    }
    WORKSPACES {
        bigint id PK
        bigint owner_user_id FK
        varchar name
        enum visibility
    }
    WORKSPACE_MEMBERSHIPS {
        bigint id PK
        bigint workspace_id FK
        bigint user_id FK
        datetime joined_at
        enum designation
    }
    WORKSPACE_INVITATIONS {
        bigint workspace_id PK,FK
        binary code_lookup UK
        binary link_lookup UK
        text encrypted_code
        text encrypted_link
        datetime expires_at
        datetime revoked_at
    }
    WORKSPACE_JOIN_REQUESTS {
        bigint id PK
        bigint workspace_id FK
        bigint applicant_user_id FK
        bigint decided_by_user_id FK
        enum method
        enum status
        tinyint pending_marker
        datetime created_at
        datetime decided_at
    }
    PROJECTS {
        bigint id PK
        bigint workspace_id FK
        varchar status
        date due_date
    }
    PROJECT_MEMBERSHIPS {
        bigint id PK
        bigint workspace_id FK
        bigint project_id FK
        bigint user_id FK
    }
    TASKS {
        bigint id PK
        bigint project_id FK
        varchar status
        varchar priority
        date due_date
        bigint version
    }
    TASK_ASSIGNMENTS {
        bigint id PK
        bigint project_id FK
        bigint task_id FK
        bigint user_id FK
        bigint assigned_by_user_id FK
    }
    SUBMISSIONS {
        bigint id PK
        bigint task_id FK
        bigint submitted_by_user_id FK
        int attempt_number
        datetime submitted_at
    }
    SUBMISSION_LINKS {
        bigint id PK
        bigint submission_id FK
        tinyint position
        varchar url
    }
    FILES {
        bigint id PK
        varchar storage_key UK
        binary sha256
        varchar state
    }
    SUBMISSION_ATTACHMENTS {
        bigint id PK
        bigint submission_id FK
        bigint file_id FK,UK
        tinyint position
    }
    REVIEWS {
        bigint submission_id PK,FK
        bigint reviewed_by_user_id FK
        varchar decision
        varchar feedback
    }
    CHANNELS {
        bigint id PK
        bigint workspace_id FK
        varchar channel_key
    }
    CHANNEL_POSTS {
        bigint id PK
        bigint channel_id FK
        bigint author_user_id FK
        bigint reply_to_post_id FK
        boolean pinned
    }
    RESOURCES {
        bigint id PK
        bigint workspace_id FK
        bigint author_user_id FK
        bigint file_id FK,UK
        varchar url
        bigint version
    }
    TASK_ACTIVITIES {
        bigint id PK
        bigint task_id FK
        bigint actor_user_id FK
        varchar event_type
        json changes
    }
    NOTIFICATION_READS {
        bigint user_id PK,FK
        bigint workspace_id PK,FK
        binary notice_key PK
        datetime read_at
    }
    MUTATION_RECEIPTS {
        bigint id PK
        bigint actor_user_id FK
        varchar scope_key
        varchar idempotency_key
        binary request_digest
        datetime expires_at
    }
```
