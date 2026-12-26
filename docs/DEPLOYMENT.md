# Deployment & Backup Guide (Not Deployed Yet)

Travelerly is prepared for deployment on **Vercel** + **Supabase** (not publicly deployed in this session).

## 1. Separate Dev & Production Databases
- Create two Supabase projects: `travelerly-dev` and `travelerly-prod` (region: **South Asia / Mumbai**).
- Apply migrations in exact order using the SQL Editor or Supabase CLI:
  1. `supabase/migrations/0001_initial_schema.sql`
  2. `supabase/migrations/0002_phase3_essentials.sql`
  3. `supabase/migrations/0003_phase5_trips_cases.sql`
- **Never** run `supabase/seed.sql` (invented demo places) on production.

## 2. Backups Before Every Migration
- Run `pg_dump` or trigger a Supabase Dashboard backup before applying any schema migration.
- Test restoring a backup on `travelerly-dev` before launch.

## 3. Vercel Environment Variables
Set in Vercel → Project Settings → Environment Variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `SUPABASE_SERVICE_ROLE_KEY` (**Server-only — never prefix with `NEXT_PUBLIC_`**)
- `ENABLE_COMPANIONS=false` (keep OFF until verification, moderation, and legal review complete)
- Optional (Phase 3+ after approval): `DATA_GOV_API_KEY`, `DATA_GOV_HOSPITAL_RESOURCE_ID`, `TRANSLATE_API_KEY`, `AI_API_KEY`

## 4. Launch Checklist
- Review `src/app/privacy/page.tsx` with a legal advisor (DPDP Act 2023 & 2025 Rules).
- Have native speakers review `src/lib/i18n/hi.json`, `src/lib/i18n/mr.json`, and `/language` phrase cards.
- Replace the in-memory rate limiter (`src/lib/rate-limit.ts`) with Redis/Upstash KV for multi-region Vercel serverless instances.
- Run `npm run typecheck && npm run lint && npm run test && npm run build && npm run test:e2e`.
