# Phase 7.3 backend environment setup

**Status: Laravel and API health verified. MySQL application connectivity awaits local database provisioning and credentials.**

## Windows environment

| Component | Verified version or result |
| --- | --- |
| PHP CLI | 8.4.29 NTS x64 at C:/php/php.exe. Required framework and test extensions were available, including PDO MySQL, PDO SQLite, Fileinfo, ZIP, Intl, Mbstring and OpenSSL. |
| Composer | 2.11.4. The backend's installed packages passed the platform requirements check. |
| MySQL | CLI 8.4.13. The MySQL84 Windows service is running and listening on port 3306. The server version will also be checked through Laravel once credentials are configured. |
| MySQL Workbench | Installed. Windows registry reports 26.10.1. |
| Git | 2.56.1.windows.1. Separate frontend and backend working trees. |
| Laravel | Official 13.11.0 skeleton with Laravel Framework 13.49.0 and PHPUnit 12.5.52 resolved in composer.lock. |

## Backend setup

The sibling project is at `C:/Program_Language/Project_Backend/Sthapna-backend`. It was created through Composer with `--no-scripts`, then package discovery and application key generation ran separately. The Laravel starter users/session, cache and jobs migration files remain untouched. No migrations ran and the SQLite bootstrap file was absent. Review the starter tables against the [database dictionary](database-dictionary.md) before Phase 7.4.

The backend uses the local configuration name Sthapna, UTC system and MySQL connection time, Asia/Phnom_Penh academic time, file-backed local session/cache, synchronous queue, and a private local storage disk. The generated key and database connection values belong in the ignored backend `.env`. The committed template can contain placeholders only. Sanctum sessions remain planned for Phase 7.5.

## MySQL administrator step

Inspect whether `sthapna_db` exists before provisioning. If absent, create it with `utf8mb4` and `utf8mb4_0900_ai_ci`. Create or reuse a dedicated local account with access scoped to `sthapna_db`. Use the administrator console for account creation and schema grants. Configure its password directly in the backend `.env`; keep both administrator and application credentials out of command output and source control.

Verify connectivity through Laravel using a read-only query, including the selected database, server version, and schema charset and collation. Check for existing tables before any Phase 7.4 migration work. Deployment or migration credentials are separate from this application account.

## Health and tests

- The app starts on `http://127.0.0.1:8000`. `GET /api/v1/health` returned HTTP 200 and exactly `{"status":"ok"}`. The endpoint is independent of MySQL.
- `php artisan test` passed 3 tests with 6 assertions. The health feature test verifies the exact JSON body and the SQLite in-memory test configuration. Cache and session are array-backed in tests.
- Git ignore rules were checked for `.env`, `.env.testing` and `vendor/`. The new repository has no commits. Frontend implementation and its existing Git changes were preserved.

See the sibling backend README for startup, configuration and testing commands. [Laravel routing reference](https://laravel.com/docs/13.x/routing) · [Composer create-project](https://getcomposer.org/doc/03-cli.md#create-project)
