# Architecture Overview

## Monorepo Layout

- `frontend/` — React 18 + Vite 6 + Tailwind CSS v4 + React Router 7 + Lucide React.
- `backend/` — Reserved Python backend service (`app/api`, `app/models`, `app/schemas`, `app/services`, `app/core`, `tests`). No application code has been written yet pending backend architecture confirmation.
- `supabase/` — Reserved Supabase PostgreSQL migrations (`migrations/`) and seed data (`seed.sql`) for auth and relational storage.
- `docs/` — Architecture decisions, API contracts, and setup guides.

## Integration Boundaries

- **Frontend → Backend API:** Configured via `VITE_API_BASE_URL` (read in `frontend/src/services/config.js` and enforced by `frontend/src/services/apiClient.js`).
- **Auth & Database (Supabase):** Configured via environment variables only — never commit credentials, service role keys, or `.env*` files.
- **Independent Features:** Each of the five product modules owns its folder under `frontend/src/features/`:
  1. `phrasebook/` — Feature 9 (Smart Travel Phrasebook) — UI ready, awaiting backend API & Supabase schema.
  2. `cost-calculator/` — Feature 7 (True Cost Calculator) — Planned.
  3. `help-desk/` — Feature 20 (Travel Help Desk & Emergency Assistance) — Planned.
  4. `fair-price/` — Feature 8 (Fair Price Guide & Tourist Scam Alerts) — Planned.
  5. `trip-planner/` — Feature 10 (Unified Trip Planner) — Planned.

## Git History Note

An earlier Node/Express + SQLite prototype for Feature 9 is preserved in Git commit `4608298` if you want to reference its API contract or multilingual seed phrases when designing the Supabase PostgreSQL schema and Python backend.
