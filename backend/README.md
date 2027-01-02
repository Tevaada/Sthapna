# Sthapna backend

Laravel 13 REST API foundation for the separate Next.js frontend. Use PHP 8.4 x64 CLI, Composer 2 and MySQL 8.4 LTS. Verify the runtime with `php -v`, `php -m`, `composer --version`, and `composer check-platform-reqs`.

## Local setup

1. Run `composer install` to install the versions in the lockfile.
2. Copy `.env.example` to `.env` on a fresh checkout and run `php artisan key:generate`. Keep the key and database password in this ignored local file. Leave the template blank for secrets.
3. Have the MySQL administrator verify whether `sthapna_db` already exists. If absent, create it with `utf8mb4` and `utf8mb4_0900_ai_ci`. Use a dedicated local account scoped to that schema. Enter its credentials in `.env`. Phase 7.3 uses a read-only connection probe. Future DDL runs under a separately authorized migration account.
4. Run `php artisan serve --host=127.0.0.1 --port=8000`. Use `http://127.0.0.1:8000/api/v1/health` to check the API. HTTP 200 with `{"status":"ok"}` confirms application startup. It does not query MySQL.
5. Run `php artisan test`. PHPUnit uses SQLite in memory and array cache and session stores. The health test uses no schema. For a read-only development connection check, run `php artisan db:show --database=mysql` after supplying credentials, or use a Laravel query for `SELECT 1`.

Laravel runs in UTC. The academic timezone is `Asia/Phnom_Penh`, from `config/academic.php`. Private files will use Laravel's local disk under `storage/app/private`. Development log files live under `storage/logs`.

## Project layout

- `bootstrap/app.php` registers the versioned API routes in `routes/api.php`.
- `config/` holds environment-based settings.
- `app/Http/` is the future home for controllers, Form Requests, and API Resources. Domain actions and policies will live under `app/` when implemented, with Eloquent models under `app/Models/`.
- `database/migrations/` contains the six Phase 7.4 migration groups. They replace the unapplied starter migrations and create the 20 approved domain and infrastructure tables, with Laravel's separate migration ledger.
- `tests/Feature/` holds HTTP behavior tests.

## Phase 7.4 verification

Use the configured empty `sthapna_test` schema with `sthapna_test_runner@localhost`. Copy `.env.testing.example` to the ignored `.env.testing` if needed, then enter only the test-account credential in `DB_TEST_PASSWORD`. From `backend/`, run `php vendor/bin/phpunit --configuration phpunit.mysql.xml`. The suite checks the authenticated schema and grant scope, then applies, rolls back and reapplies the migrations. It refuses a nonempty schema. The ordinary `php artisan test` suite remains isolated on SQLite memory.

Development migrations require separate approval. Keep `sthapna_app` restricted to runtime access. For an approved development run, provision a separate local `sthapna_migrator` scoped to `sthapna_db` and use an ignored `.env.migration` with the MySQL connection options and that account's password. Verify the selected schema and account before running `php artisan migrate --env=migration`. Remove the migration access after the run. Do not use `migrate:fresh` or seed development as part of schema verification.

## Phase 7.5 authentication

Use database sessions through the existing approved sessions table. No Sanctum token-table migration is needed for cookie sessions. See the [authentication API](../docs/backend-authentication.md) for first-party origins, CSRF, session cookies and account roles.

The guarded MySQL suite also launches a temporary loopback Laravel server and exercises real HTTP cookies, CSRF and session expiration against `sthapna_test`. The standard PHPUnit suite continues to use SQLite in memory and does not provision accounts.
