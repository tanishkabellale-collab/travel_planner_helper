# Supabase Database Setup (Features #1 & #3)

## Migrations

Apply these files in order using the Supabase Dashboard **SQL Editor** or the Supabase CLI (`supabase db push`):

1. `supabase/migrations/202612250001_connectivity_schema_and_rls.sql`
   - Creates `public.connectivity_locations` and `public.connectivity_plans` with constraints, indexes, `updated_at` triggers, and strict Row Level Security (RLS).
2. `supabase/migrations/202612250002_postgis_nearby_support.sql`
   - Inspects `pg_available_extensions` for `postgis`.
   - If PostGIS is available: enables `postgis`, adds a trigger-maintained `location_geog` (`geography(Point, 4326)`) column + GiST index, and creates `public.get_nearby_connectivity_locations` (`SECURITY INVOKER`) using `ST_DWithin` and `ST_Distance`.
   - If PostGIS is unavailable: keeps `latitude`/`longitude` B-tree indexing and creates a clamped Haversine fallback version of `public.get_nearby_connectivity_locations` without failing the migration.
3. `supabase/migrations/202612250003_connectivity_read_permissions.sql`
   - Grants `USAGE` on `schema public` and `SELECT` on `public.connectivity_locations` and `public.connectivity_plans` to `anon` and `authenticated` while preserving RLS.
4. `supabase/migrations/202612250004_powermap_schema_rls_and_postgis.sql`
   - Creates `public.powermap_locations`, `public.powermap_reports`, and `public.country_plug_guides` with check constraints, indexes, `updated_at` triggers, and RLS.
   - Grants `SELECT` on published records to `anon` and `authenticated`, plus `INSERT` on `public.powermap_reports` to `authenticated` users (`auth.uid() = user_id`, `is_demo = false`, `verification_status = 'community_reported'`), with an insert trigger updating parent location status/timestamps.
   - Adds a trigger-maintained `location_geog` (`geography(Point, 4326)`) column, GiST index, and `SECURITY INVOKER` `public.get_nearby_powermap_locations` RPC (with clamped Haversine fallback).

## Repeatable Seed Data

### Feature #1 — Smart Connectivity Finder

- **Option A (SQL Editor):** Run `supabase/seed.sql`. Uses `ON CONFLICT (slug) DO UPDATE`, so re-running it never creates duplicates. All seeded records have `is_demo = true`.
- **Option B (CLI script):** Set `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` and run `node scripts/seed-connectivity.mjs`.

### Feature #3 — PowerMap

- **Option A (SQL Editor):** Run `supabase/seed_powermap.sql`. Idempotently upserts 20 fictional Pune charging locations, 50 simulated community reports, and 10 country plug compatibility guides (`is_demo = true`, `verification_status = 'simulated'`).
- **Option B (CLI script):** Set `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` and run `node scripts/seed-powermap.mjs`.

## Verifying PostGIS & RLS in SQL Editor

```sql
-- Check whether PostGIS is enabled and which spatial engine the RPCs report
select extname, extversion from pg_extension where extname = 'postgis';

select name, area, round(distance_meters) as dist_m, spatial_engine
from public.get_nearby_connectivity_locations(18.5362, 73.8615, 15000, 5);

select name, area, round(distance_meters) as dist_m, spatial_engine
from public.get_nearby_powermap_locations(18.5362, 73.8615, 15000, 5);
```
