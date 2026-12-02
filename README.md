# TRAMPIST

TRAMPIST is the Hebrew-first foundation for a community-powered platform that
will bring people and journeys together. This repository contains the
application shell and developer infrastructure only; product workflows,
authentication flows, and database schemas are intentionally not implemented.

## Technology

- React and TypeScript with strict type checking
- Vite for development and production builds
- Tailwind CSS v4 for utility styling and design tokens
- React Router for the application routes
- Supabase JavaScript client, ready for future configuration
- ESLint and Prettier
- Cloudflare Pages-compatible static output

## Requirements

- Node.js 22.12+ (or 20.19+)
- npm

## Local development

```sh
npm install
Copy-Item .env.example .env.local
npm run dev
```

In PowerShell, copy the example environment file with the command above. On
macOS or Linux, use `cp .env.example .env.local` instead. The app shell and
placeholder pages run without Supabase credentials; Supabase features must not
be used until valid project values have been configured.

## Environment variables

Set these in `.env.local` for local development and in the Cloudflare Pages
project's environment-variable settings for deployment:

| Variable                 | Purpose                              |
| ------------------------ | ------------------------------------ |
| `VITE_SUPABASE_URL`      | Supabase project URL                 |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable/anon client key |

Use the corresponding project values from the Supabase dashboard. Never put a
service-role key or other secret in a `VITE_` variable: Vite embeds client
variables into browser code. `.env` files are ignored by Git; `.env.example`
contains placeholders only.

## Quality checks and production build

```sh
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run preview
```

`npm run build` runs the TypeScript project checks and writes the static
production site to `dist/`.

## Project structure

```text
src/
  app/                 Application shell and route configuration
  assets/              Application assets
  components/
    layout/            Reserved for shared layout components
    ui/                Foundational reusable UI components
  features/            Reserved for future feature modules
  hooks/               Reserved for shared React hooks
  lib/                 Shared integrations (Supabase client)
  pages/               Route placeholder pages
  services/            Reserved for future service modules
  styles/              Reserved for additional global styles
  types/               Reserved for shared domain types
  utils/               Reserved for shared utilities
public/                Static public assets
```

The reserved directories are organizational locations for future work, not
implemented abstractions. Add files when a feature needs them.

## Routing and language

The document uses Hebrew (`lang="he"`) and right-to-left direction
(`dir="rtl"`). Heebo Variable is bundled locally for reliable Hebrew typography.
Use CSS logical properties such as `margin-inline` and `inset-block-start` for
direction-aware layouts. The router includes placeholders for `/`, `/login`,
`/register`, `/dashboard`, `/rides`, `/rides/new`, `/rides/:id`, `/my-rides`,
`/parcels`, `/profile`, and `/community`.

## Supabase setup

Create a Supabase project when ready, copy its project URL and client
publishable/anon key into `.env.local`, and restart the Vite development server.
The centralized client and configuration status live in `src/lib/supabase.ts`.
No Supabase project, authentication flow, or database table is created here.

## Cloudflare Pages

Connect the repository to Cloudflare Pages and configure:

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Production and preview environment variables:** `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` (only when Supabase integration is configured)

Vite's static output is suitable for Pages. No deployment, remote repository,
or Cloudflare account configuration is performed by this project setup.
