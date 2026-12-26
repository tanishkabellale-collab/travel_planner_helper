# Travelerly — Phase 1 Foundation

Verified, local travel help for India. Every place shows its **facts**, **source**, **date**, and **verification status** (`Verified`, `Needs verification`, or `Unknown`).

> **Phase 1 Status:** Runs out of the box in **Demo mode** with zero API keys using invented Pune seed data stored in server memory.

---

## Requirements

- **Node.js 22 LTS** (recommended — see `.nvmrc`; avoid Node 26 + npm 11.19.0 due to an upstream npm `minipass-sized` bug).
- Optional: A free [Supabase](https://supabase.com) project for persistent Postgres + PostGIS storage and email sign-in.

---

## Quick Start (Demo Mode — No Keys Required)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your browser.
4. Try the full Phase 1 trust workflow:
   - Go to **Explore** (`/explore`), search or filter by known facts (note: places marked `Unknown` are excluded when filtering).
   - Select a place, click **Report a change**, submit a new value (e.g. WiFi speed `18` Mbps). Notice the public fact stays **unchanged** while pending.
   - Open **Admin Queue** (`/admin`, allowed on `localhost` in Demo mode) and click **Approve & verify**.
   - Return to **Explore** and confirm the fact updated with a `Verified` badge and a new check date, and an entry appeared in the audit log.
   - Visit **Emergency** (`/emergency`) for instant tap-to-call numbers (`112`, `181`, `1363`, `139`) with no login, map, or animation.

---

## Beginner Setup Guide: Connect Supabase (Persistent Mode)

1. **Create a Supabase project**
   - Go to [supabase.com](https://supabase.com), sign in, and click **New project**.
   - Choose a region close to India (e.g., **South Asia (Mumbai)**) and save your database password safely.
2. **Run the database migration**
   - In your Supabase Dashboard, open **SQL Editor → New query**.
   - Copy and paste the full contents of [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) and click **Run**.
   - This enables PostGIS, creates all 8 tables (`profiles`, `sources`, `places`, `facts`, `reports`, `verifications`, `saved_places`, `audit_log`), adds the spatial GIST index, sets up Row Level Security (RLS), prevents users from changing their own `role`, and creates the `review_report` and `search_places` RPC functions.
3. **Seed demo Pune places**
   - Open another SQL query, paste [`supabase/seed.sql`](supabase/seed.sql), and click **Run**.
   - All seeded places have invented names and `is_demo = true`.
4. **Configure environment variables**
   - Copy `.env.example` to `.env.local`:
     ```bash
     cp .env.example .env.local
     ```
   - In Supabase Dashboard, go to **Project Settings → API** and copy:
     - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
     - **Publishable key** (or Anon key on older projects) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
     - **Service role / secret key** → `SUPABASE_SERVICE_ROLE_KEY` (server-only — never share or prefix with `NEXT_PUBLIC_`).
5. **Create your first admin user**
   - Restart `npm run dev` so Next.js reads `.env.local`.
   - Open `/login`, sign up / sign in with your email.
   - In Supabase **SQL Editor**, promote your own account once:
     ```sql
     update public.profiles
     set role = 'admin'
     where id = (select id from auth.users where email = 'you@example.com');
     ```
   - Regular users cannot change their own `role` — the database trigger blocks it automatically.
6. **Verify persistence & permissions**
   - Submit a report, approve it in `/admin`, restart `npm run dev`, and confirm the updated fact and audit log persist.

---

## Scripts & Testing

| Command | What it runs |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run typecheck` | TypeScript strict check (`tsc --noEmit`) |
| `npm run lint` | ESLint check |
| `npm run test` | Vitest unit & repository trust-rule tests |
| `npm run build` | Production Next.js build |
| `npm run test:e2e` | Playwright end-to-end tests (report → approve + 360px overflow) |

If Playwright Chromium is not installed yet, run once:
```bash
npx playwright install chromium
```

---

## Architecture Overview

```
Browser (Next.js App Router, MapLibre GL, Tailwind)
  → Next.js Pages & Route Handlers (Zod validation + rate limit)
    → Repository Interface (src/lib/db/interface.ts)
      ├── DemoRepository (in-memory Pune seed data when no keys)
      └── SupabaseRepository (Postgres + PostGIS + Auth + RLS)
```

Future external services (`data.gov.in`, `Bhashini`, AI assistant) are stubbed behind interfaces in `src/lib/providers/interfaces.ts` and are **not** wired in Phase 1.

### Map Attribution & Terms
Map tiles use **OpenFreeMap** (`https://tiles.openfreemap.org/styles/liberty`) with visible attribution: `OpenFreeMap © OpenMapTiles · Data © OpenStreetMap`. The public instance is free with no SLA; if the map fails or is offline, the Explore place list and coordinate directions links remain fully usable.

---

## Folder Structure

- `src/app/` — App Router pages and API route handlers
- `src/features/` — `places/`, `admin/`, `auth/`
- `src/components/` — Shared layout shell, UI primitives, badges, SVG art, error boundaries
- `src/lib/` — Database repositories, Supabase clients, Zod schemas, rate limiter, constants, provider stubs
- `src/themes/` — Theme config foundation (full state SVG scenes come in Phase 2)
- `supabase/` — SQL migration (`0001_initial_schema.sql`) and seed (`seed.sql`)
- `tests/` — Vitest unit tests (`tests/unit/`) and Playwright E2E tests (`tests/e2e/`)
- `docs/` — Project notes and progress mirror
