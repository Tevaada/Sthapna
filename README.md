# Sthapna

Build Ideas Into Reality.

Sthapna is a student project collaboration and management application built with Next.js App Router, React, JavaScript/JSX, Tailwind CSS v4, and Lucide React.

## Getting started

Install the existing dependencies and start the development server:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available application routes

- `/` — Landing page
- `/login` and `/signup` — Authentication entry pages
- `/workspaces` — Workspace selection
- `/workspaces/[workspaceId]/dashboard` — Workspace overview
- `/workspaces/[workspaceId]/projects` — Project management (mock data)
- `/workspaces/[workspaceId]/tasks`, `review`, `channels`, `resources`, `notifications`, and `settings` — Workspace feature pages

## Source organization

- `src/app/` contains routes and route boundaries.
- `src/components/` contains application layouts and reusable UI components.
- `src/features/projects/` contains project components and the mock project service.
- `src/config/`, `src/constants/`, `src/data/`, `src/lib/`, and `src/styles/` contain configuration, shared constants, mock data, utilities, and design tokens.

Inter and Noto Sans Khmer are loaded through the existing Next.js font configuration. The mock project service is available for future asynchronous integration.

## Verification

```bash
npm run lint
npm run build
npm run start
```

The production server uses the generated build.
