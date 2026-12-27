-- ============================================================================
-- Migration 008: Local Picks Official Provenance & Non-Destructive Schema Update
-- ============================================================================
-- Purpose:
--   Add verifiable official source provenance metadata to
--   public.localpicks_experiences while preserving ALL existing synthetic demo
--   records, RLS policies, grants, and PostGIS spatial indexes.
--
-- Safety:
--   - 100% additive and idempotent (safe to re-run).
--   - Does NOT drop tables, truncate rows, or delete synthetic demo records.
--   - Does NOT modify migrations 001–007.
--   - Separates official Maharashtra records (data_status = 'verified') from
--     synthetic demo records (data_status = 'demo').
--
-- Rollback Strategy (manual, only if reverting this migration):
--   -- 1. Remove official records (only rows flagged official/non-demo):
--   --    delete from public.localpicks_experiences where data_status = 'verified' and is_demo = false;
--   --    delete from public.localpicks_hosts where slug = 'official-maharashtra-public-directory';
--   -- 2. Drop added columns:
--   --    alter table public.localpicks_experiences
--   --      drop column if exists district,
--   --      drop column if exists address,
--   --      drop column if exists official_website,
--   --      drop column if exists opening_hours,
--   --      drop column if exists image_url,
--   --      drop column if exists source_name,
--   --      drop column if exists source_url,
--   --      drop column if exists source_type,
--   --      drop column if exists verified_at,
--   --      drop column if exists data_status;
--   -- 3. Drop added index:
--   --    drop index if exists public.idx_localpicks_experiences_data_status;
-- ============================================================================

-- 1. Add provenance and official attraction metadata columns (all safe defaults / nullable)
alter table public.localpicks_experiences
  add column if not exists district text,
  add column if not exists address text,
  add column if not exists official_website text,
  add column if not exists opening_hours text,
  add column if not exists image_url text,
  add column if not exists source_name text,
  add column if not exists source_url text,
  add column if not exists source_type text,
  add column if not exists verified_at timestamptz,
  add column if not exists data_status text not null default 'demo';

-- 2. Add check constraints idempotently
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_localpicks_experiences_source_type'
      and conrelid = 'public.localpicks_experiences'::regclass
  ) then
    alter table public.localpicks_experiences
      add constraint chk_localpicks_experiences_source_type
      check (
        source_type is null
        or source_type in ('government', 'official-provider', 'partner', 'demo')
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_localpicks_experiences_data_status'
      and conrelid = 'public.localpicks_experiences'::regclass
  ) then
    alter table public.localpicks_experiences
      add constraint chk_localpicks_experiences_data_status
      check (data_status in ('verified', 'unverified', 'demo'));
  end if;
end $$;

-- 3. Allow unknown ticket fees and unknown visit durations to be stored as NULL
--    (never fabricate ₹0 or arbitrary durations for official public attractions).
alter table public.localpicks_experiences
  alter column cost_inr drop not null;

alter table public.localpicks_experiences
  alter column duration_min drop not null;

alter table public.localpicks_experiences
  alter column cost_includes set default 'See official source for current entry fee details';

-- 4. Index data_status for fast official-vs-demo separation
create index if not exists idx_localpicks_experiences_data_status
  on public.localpicks_experiences (data_status, status, is_published);

-- 5. Idempotently mark existing synthetic demo rows as demo provenance
update public.localpicks_experiences
set
  source_type = coalesce(source_type, 'demo'),
  data_status = 'demo'
where is_demo = true
  and is_synthetic = true
  and source_type is null;

-- 6. Preserve public read-only SELECT access (no new write privileges granted)
--    Existing RLS policies on public.localpicks_experiences already allow:
--      - anon & authenticated SELECT where status = 'approved' and is_published = true.
