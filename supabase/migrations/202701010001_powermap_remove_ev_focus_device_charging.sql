-- ============================================================================
-- Migration (FOR REVIEW ONLY — NOT EXECUTED):
-- PowerMap — Remove EV Charging & Refocus on Six-State Mobile Phone Charging
-- ============================================================================
-- Purpose:
--   1. Drop public.powermap_official_ev_networks (EV charging directory table).
--   2. Preserve all existing mobile phone charging locations (20 Pune demo rows),
--      all 50 community status reports, and country_plug_guides.
--   3. Expand public.powermap_locations.category to include traveller-friendly
--      mobile charging locations: 'Tourist Attraction', 'Railway Station',
--      and 'Bus Stand'.
--   4. Remove EV-only columns and restrict power_kind to 'device_outlet'.
--
-- Safety:
--   - Idempotent (uses IF EXISTS / guarded constraint replacements).
--   - Does NOT delete or alter existing phone-charging demo rows or reports.
--   - Do NOT execute without explicit approval and a fresh DB backup.
-- ============================================================================

-- 1. Drop EV charging network directory table (and its RLS policies/triggers/indexes)
drop table if exists public.powermap_official_ev_networks;

-- 2. Expand allowed mobile charging location categories
alter table public.powermap_locations
  drop constraint if exists powermap_locations_category_check;

alter table public.powermap_locations
  add constraint powermap_locations_category_check
  check (
    category in (
      'Tourist Attraction',
      'Railway Station',
      'Bus Stand',
      'Airport',
      'Transit Hub',
      'Café',
      'Coworking',
      'Mall',
      'Library',
      'Hotel',
      'Public Lounge'
    )
  );

-- 3. Restrict power_kind strictly to mobile/device outlets (no ev_charger)
alter table public.powermap_locations
  drop constraint if exists chk_powermap_locations_power_kind;

update public.powermap_locations
set power_kind = 'device_outlet'
where power_kind is distinct from 'device_outlet';

alter table public.powermap_locations
  add constraint chk_powermap_locations_power_kind
  check (power_kind = 'device_outlet');

-- 4. Drop EV-only columns from public.powermap_locations
alter table public.powermap_locations
  drop column if exists operator_name,
  drop column if exists connector_types,
  drop column if exists charging_capacity_kw,
  drop column if exists tariff_info;

-- 5. Allow NULL for unknown USB-A / USB-C / fast-charging capabilities
--    (avoids misrepresenting unverified capabilities as false / unavailable).
alter table public.powermap_locations
  alter column usb_a_available drop not null,
  alter column usb_a_available drop default,
  alter column usb_c_available drop not null,
  alter column usb_c_available drop default,
  alter column fast_charging_available drop not null,
  alter column fast_charging_available drop default;

-- 6. Keep existing six-state, source_type, and data_status checks and indexes intact
create index if not exists idx_powermap_locations_state_data_status
  on public.powermap_locations (state, data_status, is_demo, is_published);
