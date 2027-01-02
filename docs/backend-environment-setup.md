# Phase 7.3 backend environment setup

**Status: Phase 7.3 complete. Laravel, MySQL application connectivity, and API health verified. Phase 7.4 awaits approval.**

## Windows environment

| Component | Verified version or result |
| --- | --- |
| PHP CLI | 8.4.29 NTS x64 at C:/php/php.exe. Required framework and test extensions were available, including PDO MySQL, PDO SQLite, Fileinfo, ZIP, Intl, Mbstring and OpenSSL. |
| Composer | 2.11.4. The backend's installed packages passed the platform requirements check. |
| MySQL | CLI and server 8.4.13. Laravel reached the local MySQL84 service on port 3306. |
| MySQL Workbench | Installed. Windows registry reports 26.10.1. |
| Git | 2.56.1.windows.1. Separate frontend and backend working trees. |
| Laravel | Official 13.11.0 skeleton with Laravel Framework 13.49.0 and PHPUnit 12.5.52 resolved in composer.lock. |

## Backend setup

Run Laravel from [backend/](../backend/README.md) in the monorepo. The project was originally scaffolded in the sibling `Sthapna-backend` directory through Composer with `--no-scripts`. Package discovery and key generation ran separately. The original sibling is retained. The Laravel starter users/session, cache and jobs migration files remain untouched. No migrations ran and the SQLite bootstrap file was absent. Review the starter tables against the [database dictionary](database-dictionary.md) before Phase 7.4.

The backend uses the local configuration name Sthapna, UTC system and MySQL connection time, Asia/Phnom_Penh academic time, file-backed local session/cache, synchronous queue, and a private local storage disk. The generated key and database connection values belong in the ignored backend `.env`. The committed template can contain placeholders only. Sanctum sessions remain planned for Phase 7.5.

## MySQL provisioning and verification

The user provisioned `sthapna_db` and configured the dedicated application password directly in the ignored backend `.env`. A Laravel read-only probe confirmed the selected database, the dedicated local `sthapna_app@localhost` account, UTC session time, `utf8mb4` and `utf8mb4_0900_ai_ci`. It found zero tables visible to the application account. No database writes or migrations were run during verification.

The Phase 7.3.1 monorepo connection was reverified after restoring the existing application password to the ignored `backend/.env`. Laravel again reached MySQL 8.4.13 as the dedicated local account and confirmed the expected schema, collation and UTC session.

Use separately authorized migration credentials for Phase 7.4. The application account is the runtime connection.

## Health and tests

- The app starts on `http://127.0.0.1:8000`. `GET /api/v1/health` returned HTTP 200 and exactly `{"status":"ok"}`. The endpoint is independent of MySQL.
- `php artisan test` passed 3 tests with 6 assertions. The health feature test verifies the exact JSON body and the SQLite in-memory test configuration. Cache and session are array-backed in tests.
- Git ignore rules were checked for `.env`, `.env.testing` and `vendor/`. The new repository has no commits. Frontend implementation and its existing Git changes were preserved.

See the [backend README](../backend/README.md) for startup, configuration and testing commands. [Laravel routing reference](https://laravel.com/docs/13.x/routing) · [Composer create-project](https://getcomposer.org/doc/03-cli.md#create-project)
