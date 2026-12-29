-- ============================================================================
-- Official Seed Script: Connectivity Finder (Regulators, PM-WANI & Telecom Portals)
-- ============================================================================
-- Prerequisites:
--   1. Migration 001–003 (base connectivity tables & read permissions)
--   2. Migration 012 (202612270005_connectivity_official_multistate.sql)
--
-- Data Integrity Rules:
--   - Zero fabricated Wi-Fi hotspots, speeds, signal strengths, or recharge prices.
--   - Clearly distinguishes general official operator/regulator directories from
--     verified street-level coverage data (live_coverage_available = false).
--   - Only records confirmed via live HTTP 200 + content check (2026-12-27)
--     are marked data_status = 'verified'.
--   - Existing demo Pune Wi-Fi locations and sample plans remain untouched.
-- ============================================================================

insert into public.connectivity_official_sources (
  slug,
  name,
  directory_kind,
  states_covered,
  source_url,
  source_type,
  coverage_notes,
  live_coverage_available,
  pricing_available,
  verified_at,
  data_status,
  is_published
)
values
  (
    'trai-official',
    'TRAI (Telecom Regulatory Authority of India)',
    'government_regulator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://www.trai.gov.in/',
    'government',
    'National telecom regulator portal publishing subscriber advisories and tariff frameworks. Not a live signal map.',
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'pmwani-official',
    'PM-WANI Public Wi-Fi Registry',
    'public_wifi_framework',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://pmwani.gov.in/',
    'government',
    'National public Wi-Fi access framework. Individual hotspot uptime, speeds, and open API feeds are not available here.',
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'airtel-esim-official',
    'Airtel Official eSIM & Traveller Support',
    'telecom_operator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://www.airtel.in/esim',
    'official-provider',
    'Official Airtel eSIM activation portal. Verify current circle plans and pricing directly on airtel.in — Safar Go does not hardcode tariffs.',
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'jio-esim-official',
    'Jio Official eSIM Portal',
    'telecom_operator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://www.jio.com/jcms/esim',
    'official-provider',
    'Official Jio eSIM activation guide. Local circle coverage and recharge prices must be checked directly on jio.com.',
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'bsnl-official',
    'BSNL Official Portal',
    'telecom_operator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://www.bsnl.co.in/',
    'official-provider',
    'Official public-sector telecom operator portal. eSIM requests are handled via Customer Service Centres (CSCs).',
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'bsnl-portal-official',
    'BSNL Self-Care & Recharge Portal',
    'telecom_operator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://portal.bsnl.in/',
    'official-provider',
    'Official BSNL self-care and prepaid recharge portal. Recharge tariffs vary by telecom circle.',
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'dot-official',
    'Department of Telecommunications (DoT)',
    'government_regulator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://dot.gov.in/',
    'government',
    'Returned HTTP 200 without matching text in initial HTML on 2026-12-27 — kept unverified pending manual browser check.',
    false,
    false,
    null,
    'unverified',
    true
  ),
  (
    'vi-esim-official',
    'Vi (Vodafone Idea) Prepaid eSIM',
    'telecom_operator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://www.myvi.in/prepaid/esim-connection',
    'official-provider',
    'Official Vi prepaid eSIM page (HTTP 200 content verified on 2026-12-30; contains eSIM & Vodafone Idea references). Local circle coverage and current pricing must be checked directly on myvi.in.',
    false,
    false,
    '2026-12-30T00:00:00Z',
    'verified',
    true
  )
on conflict (slug) do update
  set name = excluded.name,
      directory_kind = excluded.directory_kind,
      states_covered = excluded.states_covered,
      source_url = excluded.source_url,
      source_type = excluded.source_type,
      coverage_notes = excluded.coverage_notes,
      live_coverage_available = false,
      pricing_available = false,
      verified_at = excluded.verified_at,
      data_status = excluded.data_status,
      is_published = true;

-- Zero fabricated Wi-Fi hotspots inserted into public.connectivity_locations.
