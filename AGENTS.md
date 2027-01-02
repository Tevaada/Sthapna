<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Monorepo

- Run Next.js commands in `frontend/`. The installed Next.js guides are under `frontend/node_modules/next/dist/docs/`.
- Run Laravel commands in `backend/`. Shared documentation and verification artifacts live at the repository root.

## Verification artifacts

- Never create phase-specific screenshot folders in the project root.
- Store temporary browser screenshots in `artifacts/screenshots/`.
- Store generated test reports in `artifacts/test-reports/`.
- Store temporary logs in `artifacts/logs/`.
- Remove unnecessary test artifacts after successful verification.
- Never commit generated testing artifacts.
- Preserve reusable tests and important project documentation.
