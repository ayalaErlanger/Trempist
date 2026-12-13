# TRAMPIST

TRAMPIST is a Hebrew-first, community-based ride-sharing and parcel delivery
client MVP. The interface is RTL and uses a taxi-inspired yellow, black, and
white identity. This repository currently runs in local demo mode; it does not
connect to Supabase or provide production authentication.

## Technology

- React and TypeScript with strict type checking
- Vite for development and production builds
- Custom responsive CSS, with Tailwind CSS v4 available for utility styling
- React Router for the application routes
- A centralized TypeScript demo store persisted in localStorage
- Supabase client configuration reserved for future integration
- ESLint and Prettier
- Cloudflare Pages-compatible static output

## Requirements

- Node.js 22.12+ (or 20.19+)
- npm

## Local development

```sh
npm install
npm run dev
```

Vite prints the local URL after startup. No environment file or backend
credentials are required for the demo application.

## Demo accounts

All demo accounts use the password `demo123`:

| Account | Email                  | Role                       |
| ------- | ---------------------- | -------------------------- |
| Ayala   | `ayala@trampist.demo`  | Regular user               |
| Daniel  | `daniel@trampist.demo` | Regular user               |
| Noa     | `noa@trampist.demo`    | Community administrator    |
| Avi     | `admin@trampist.demo`  | Platform administrator     |
| Tamar   | `tamar@trampist.demo`  | North community member     |
| Tal     | `tal@trampist.demo`    | Pending membership request |

Use the account selector in the top bar to switch demo identities. The sidebar
includes a reset action that restores the original sample data.

## Included workflows

- Search and publish rides, request seats, approve or reject requests, cancel
  rides, and manage waiting lists.
- Publish parcel requests, submit and select delivery offers, and update a
  delivery from accepted to collected and delivered.
- Request community membership by invitation code, approve or reject requests,
  switch between approved communities, and administer assigned communities.
- Create, edit, activate, and deactivate communities as a platform
  administrator; assign community administrators.
- Manage a profile, phone visibility, and read/unread notifications.

Demo records are scoped to active communities with approved membership. Changes
persist in `localStorage` for this browser until the reset action is used.

## Environment variables

Set these in `.env` for local development and in the Cloudflare Pages
project's environment-variable settings for deployment:

| Variable                        | Purpose                         |
| ------------------------------- | ------------------------------- |
| `VITE_SUPABASE_URL`             | Supabase project URL            |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable client key |

Use the corresponding project values from the Supabase dashboard. Never put a
service-role key or other secret in a `VITE_` variable: Vite embeds client
variables into browser code. `.env` files are ignored by Git; `.env.example`
contains empty values only. Fill in the project URL and publishable key from the
Supabase project settings. Do not use a service-role key in the browser.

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
  context.ts           Demo state context and access helpers
  pages/               Auth, rides, parcels, accounts, and communities
  lib/                 Formatting and Supabase client configuration
  services/            Demo data models, persistence, and business rules
  styles/              Reserved for additional global styles
  types/               Reserved for shared domain types
  utils/               Reserved for shared utilities
public/                Static public assets
```

The demo data service is the single client-side data boundary. It can later be
replaced or adapted to call Supabase services without moving business logic
into page components.

## Routing and language

The document uses Hebrew (`lang="he"`) and right-to-left direction
(`dir="rtl"`). Heebo Variable is bundled locally. Main routes include `/login`,
`/register`, `/recover`, `/dashboard`, `/rides`, `/rides/new`, `/rides/:id`,
`/my-rides`, `/parcels`, `/parcels/new`, `/parcels/:id`, `/my-parcels`,
`/delivery-offers`, `/notifications`, `/profile`, `/communities`,
`/communities/:id`, `/admin/community`, and `/admin/platform`.

## Demo limitations

Demo login and registration are client-side conveniences, not secure
authentication. Passwords and sample data are stored in browser localStorage.
Do not use real personal information. Client-side roles only shape the demo
experience; a production release must enforce membership, authorization, and
data access in the backend and database. Password recovery does not send email.

## Supabase setup

The centralized client and initialization status live in `src/lib/supabase.ts`.
When both variables are present, the module initializes the client and logs a
credential-free status message in the browser console. With blank values, the
existing demo mode and localStorage continue to work. This MVP does not yet use
Supabase for authentication, storage, or data; backend persistence and
server-side authorization still need implementation.

## Cloudflare Pages

Connect the repository to Cloudflare Pages and configure:

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Production and preview environment variables:** `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY` (only when Supabase is configured)

Vite's static output is suitable for Pages. No deployment, remote repository,
or Cloudflare account configuration is performed by this project setup.
