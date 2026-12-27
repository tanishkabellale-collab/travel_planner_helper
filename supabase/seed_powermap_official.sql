-- ============================================================================
-- Official Seed Script: PowerMap EV Government Portals & CPO Networks
-- ============================================================================
-- Prerequisites:
--   1. Migration 004 (202612250004_powermap_schema_rls_and_postgis.sql)
--   2. Migration 011 (202612270004_powermap_official_ev_multistate.sql)
--
-- Data Integrity Rules:
--   - Does NOT fabricate individual EV station addresses, coordinates,
--     connector kW ratings, tariffs, or live availability.
--   - Does NOT modify or delete existing synthetic demo phone/laptop outlets.
--   - Only records confirmed via live HTTP 200 + content check (2026-12-27)
--     are marked data_status = 'verified'.
--   - All networks declare live_status_available = false ("Live status unavailable.").
-- ============================================================================

insert into public.powermap_official_ev_networks (
  slug,
  name,
  network_kind,
  states_covered,
  source_url,
  source_type,
  coverage_notes,
  live_status_available,
  verified_at,
  data_status,
  is_published
)
values
  (
    'bee-india-official',
    'Bureau of Energy Efficiency (BEE)',
    'government_portal',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://beeindia.gov.in/',
    'government',
    'National nodal ministry body overseeing public EV charging infrastructure policy across India. Live station API not publicly open.',
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'msedcl-evcs-maharashtra',
    'MSEDCL EV Charging Portal (Maharashtra)',
    'state_nodal_agency',
    array['maharashtra'],
    'https://evincentive.mahadiscom.in/EVCS/',
    'government',
    'Maharashtra State Nodal Agency portal for EV charging station registration and policy incentives.',
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'apdcl-assam',
    'Assam Power Distribution Company (APDCL)',
    'state_nodal_agency',
    array['assam'],
    'https://www.apdcl.org/',
    'government',
    'State power utility managing EV charging tariffs and grid connections in Assam.',
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'tata-power-ez-charge',
    'Tata Power EZ Charge',
    'cpo_operator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://www.tatapower.com/ezcharge',
    'official-provider',
    'National EV charging operator. Individual station live availability, tariffs, and connector ratings require the operator app/API.',
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'statiq-ev-network',
    'Statiq EV Charging Network',
    'cpo_operator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://www.statiq.in/',
    'official-provider',
    'Public EV charging network with interoperability across highway and urban hubs. Live status requires operator app.',
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'jio-bp-pulse',
    'Jio-bp pulse',
    'cpo_operator',
    array['maharashtra', 'uttar-pradesh', 'rajasthan', 'kerala'],
    'https://www.jiobp.com/',
    'official-provider',
    'Fast-charging EV hubs co-located with fuel retail corridors. Live status unavailable via open API.',
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'glida-ev-network',
    'GLIDA (formerly Fortum Charge & Drive India)',
    'cpo_operator',
    array['maharashtra', 'uttar-pradesh', 'rajasthan', 'kerala'],
    'https://www.glida.in/',
    'official-provider',
    'DC fast-charging corridor operator. Live charger status and pricing require operator portal/app.',
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'chargemod-ev-network',
    'chargeMOD EV Network',
    'cpo_operator',
    array['kerala', 'maharashtra'],
    'https://www.chargemod.com/',
    'official-provider',
    'EV charging operator with wide presence in Kerala and expanding urban corridors. Live status unavailable via open API.',
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'ev-yatra-bee-portal',
    'EV Yatra Portal (BEE)',
    'government_portal',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://evyatra.beeindia.gov.in/',
    'government',
    'National EV public charging aggregator portal. Automated HTTP GET returned 000 on 2026-12-27 — kept unverified pending manual browser check.',
    false,
    null,
    'unverified',
    true
  )
on conflict (slug) do update
  set name = excluded.name,
      network_kind = excluded.network_kind,
      states_covered = excluded.states_covered,
      source_url = excluded.source_url,
      source_type = excluded.source_type,
      coverage_notes = excluded.coverage_notes,
      live_status_available = false,
      verified_at = excluded.verified_at,
      data_status = excluded.data_status,
      is_published = true;

-- Zero individual fabricated EV charging stations inserted into powermap_locations.
