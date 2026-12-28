# TRAMPIST

TRAMPIST is a Hebrew-first, community-based ride-sharing and parcel delivery
client MVP. The interface is RTL and uses a taxi-inspired yellow, black, and
white identity. Accounts, data, permissions and photos are served by Supabase.

## Technology

- React and TypeScript with strict type checking
- Vite for development and production builds
- Custom responsive CSS, with Tailwind CSS v4 available for utility styling
- React Router for the application routes
- Supabase for authentication, the PostgreSQL database, and photo storage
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

Complete the Supabase setup below first; without a `.env` file the application
only shows a setup message.

## Included workflows

- Search and publish rides, request seats, approve or reject requests, cancel
  rides, and manage waiting lists.
- Publish parcel requests, submit and select delivery offers, and update a
  delivery from accepted to collected and delivered.
- Request community membership by invitation code, approve or reject requests,
  switch between approved communities, and administer assigned communities.
- Create, edit, activate, and deactivate communities as a platform
  administrator; assign community administrators and delete users.
- Manage a profile, phone visibility, and read/unread notifications.

Records are scoped to active communities with approved membership, enforced by
row-level security in the database.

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
  context.ts           Application state context and access hook
  pages/               Auth, rides, parcels, accounts, and communities
  lib/                 Formatting and Supabase client configuration
  services/            Data types, authentication, and server access
  styles/              Reserved for additional global styles
  types/               Reserved for shared domain types
  utils/               Reserved for shared utilities
public/                Static public assets
```

`services/serverStore.ts` is the single data boundary: it loads what the database
lets the signed-in user see and sends every change to a database function.
Data is reloaded after each change, when the tab regains focus, and every minute.

## Routing and language

The document uses Hebrew (`lang="he"`) and right-to-left direction
(`dir="rtl"`). Heebo Variable is bundled locally. Main routes include `/login`,
`/register`, `/recover`, `/reset-password`, `/dashboard`, `/rides`, `/rides/new`, `/rides/:id`,
`/my-rides`, `/parcels`, `/parcels/new`, `/parcels/:id`, `/my-parcels`,
`/delivery-offers`, `/notifications`, `/profile`, `/communities`,
`/communities/:id`, `/admin/community`, and `/admin/platform`.

## Supabase setup

1. Create a project at <https://supabase.com>.
2. In **SQL Editor**, run every file in `supabase/migrations/` in name order.
   Do this before anyone registers.
3. Copy `.env.example` to `.env` and fill in the project URL and the
   **publishable** key from the project's API settings. Restart `npm run dev`.
4. In **Authentication → URL Configuration**, set the Site URL (for local work,
   `http://localhost:5173`) and add `<site>/communities` and
   `<site>/reset-password` as redirect URLs, for each address you use.
   In **Authentication → Providers → Email**, require at least 8 characters,
   lowercase and uppercase letters, digits, and symbols. Enable leaked-password
   protection when your Supabase plan supports it.
5. Register your own account in the application, then make it the platform
   administrator from the SQL Editor:

   ```sql
   insert into public.platform_admins (user_id)
   select id from auth.users where email = 'YOUR_EMAIL';
   ```

6. Reload the application and open `/admin/platform` to create the first
   community and assign its administrator. Give members its invitation code.

The first account can enter any text as an invitation code: no community exists
yet, so the application reports an invalid code, and the account still works.

Supabase's built-in email sender is heavily rate-limited. Configure custom SMTP
before inviting real users.

The second migration schedules a `pg_cron` job that releases unconfirmed
waiting-list seats after 15 minutes. If the SQL Editor reports that `pg_cron` is
unavailable, enable it under **Database → Extensions** and schedule
`select public.expire_ride_waitlist_seats()` every minute.

## Cloudflare Pages

Connect the repository to Cloudflare Pages and configure:

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Production and preview environment variables:** `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY` (both are required)

Vite's static output is suitable for Pages. No deployment, remote repository,
or Cloudflare account configuration is performed by this project setup.
