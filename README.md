# Sthapna

Sthapna is a student project collaboration platform. This repository contains the Next.js frontend and Laravel REST API. The frontend still uses its existing browser-local services.

| Directory | Contents |
| --- | --- |
| [frontend/](frontend/README.md) | Next.js app, package lockfile, and Edge integration tests |
| [backend/](backend/README.md) | Laravel app, Composer lockfile, and PHPUnit tests |
| [docs/](docs/backend-development-roadmap.md) | Shared architecture, database design, and verification |
| `artifacts/` | Ignored local verification output and recovery checkpoints |

## Frontend

From the repository root, run `npm --prefix frontend ci` on a fresh checkout, then `npm --prefix frontend run dev`. To verify, run `npm --prefix frontend run lint` and `npm --prefix frontend run build`. Start the production build on port 3324 before running the isolated integration suites.

```powershell
npm --prefix frontend run start -- --port 3324
# In another terminal, from the repository root
node frontend/tests/frontend-integration.mjs
node frontend/tests/frontend-integrity.mjs
```

## Backend

Use PHP 8.4, Composer 2, and MySQL 8.4 LTS. Follow the [backend setup guide](backend/README.md) from `backend/`. Keep the local Laravel key and database credentials in the ignored `backend/.env`.

```powershell
Set-Location backend
php artisan serve --host=127.0.0.1 --port=8000
# In another terminal, from backend/
php artisan test
```

`GET http://127.0.0.1:8000/api/v1/health` reports Laravel startup. MySQL connectivity is checked separately. Application migrations are reserved for Phase 7.4.
