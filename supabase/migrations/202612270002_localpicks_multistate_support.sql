-- ============================================================================
-- Migration 009: Local Picks Multi-State Support (6 Indian States)
-- ============================================================================
-- Purpose:
--   Add an explicit nullable `state` column and composite index to
--   public.localpicks_experiences so official attractions can be isolated and
--   queried accurately across all six supported Safar Go states:
--     maharashtra, assam, uttar-pradesh, rajasthan, himachal-pradesh, kerala
--
-- Safety:
--   - 100% additive and idempotent.
--   - Does NOT default new rows to 'maharashtra'.
--   - Does NOT modify migrations 001–008 or delete any existing rows.
--   - Preserves all existing RLS policies and grants.
--
-- Rollback Strategy (manual, only if reverting Migration 009):
--   -- drop index if exists public.idx_localpicks_experiences_state_status;
--   -- alter table public.localpicks_experiences drop constraint if exists chk_localpicks_experiences_state;
--   -- alter table public.localpicks_experiences drop column if exists state;
-- ============================================================================

-- 1. Add explicit `state` column (NO default value so callers must state it explicitly)
alter table public.localpicks_experiences
  add column if not exists state text;

-- 2. Enforce supported state slugs idempotently
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_localpicks_experiences_state'
      and conrelid = 'public.localpicks_experiences'::regclass
  ) then
    alter table public.localpicks_experiences
      add constraint chk_localpicks_experiences_state
      check (
        state is null
        or state in (
          'maharashtra',
          'assam',
          'uttar-pradesh',
          'rajasthan',
          'himachal-pradesh',
          'kerala'
        )
      );
  end if;
end $$;

-- 3. Safely backfill ONLY existing Pune/PCMC/Junnar records to 'maharashtra'
update public.localpicks_experiences
set state = 'maharashtra'
where state is null
  and lower(city) in ('pune', 'pimpri-chinchwad', 'junnar');

-- 4. Index for fast state + provenance + publication filtering
create index if not exists idx_localpicks_experiences_state_status
  on public.localpicks_experiences (state, data_status, status, is_published);
