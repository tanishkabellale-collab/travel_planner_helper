-- ============================================================================
-- Official Seed Script: Local Experiences (Pune & Pimpri-Chinchwad, Maharashtra)
-- ============================================================================
-- Prerequisites:
--   1. Migration 007 (202612250007_localpicks_schema_rls_and_postgis.sql)
--   2. Migration 008 (202612270001_localpicks_official_provenance.sql)
--
-- Data Integrity Rules Followed:
--   - 100% idempotent (safe to run multiple times using ON CONFLICT).
--   - Does NOT delete or overwrite existing synthetic demo records.
--   - Does NOT create fake hosts, fake reviews, fake ratings, or fake crowd logs.
--   - Uses a single clearly labelled SYSTEM directory steward record solely to
--     satisfy the existing NOT NULL host_id foreign key on public.localpicks_experiences.
--   - Unknown ticket prices (cost_inr), durations (duration_min), and unverified
--     opening hours are stored explicitly as NULL rather than fabricated.
--   - Verified date: 2026-12-27.
-- ============================================================================

-- 1. System-owned institutional directory placeholder (NOT a real private host)
insert into public.localpicks_hosts (
  slug,
  display_name,
  bio,
  home_area,
  is_synthetic,
  is_demo,
  is_published
)
values (
  'official-maharashtra-public-directory',
  'System Record · Official Public Directory',
  'System-owned reference record used exclusively to link official government and public institutional attractions (no private host implied).',
  'Pune',
  false,
  false,
  true
)
on conflict (slug) do update
  set display_name = excluded.display_name,
      bio = excluded.bio,
      home_area = excluded.home_area,
      is_synthetic = false,
      is_demo = false,
      is_published = true;

-- 2. Add public attraction categories only if not already present (preserves IDs 1..10)
insert into public.localpicks_categories (slug, name, is_published)
values
  ('museum', 'Museum', true),
  ('garden', 'Garden', true)
on conflict (slug) do nothing;

-- 3. Ensure sequence is safe after any prior manual ID seeding
select setval(
  pg_get_serial_sequence('public.localpicks_categories', 'id'),
  coalesce((select max(id) from public.localpicks_categories), 1),
  true
);

select setval(
  pg_get_serial_sequence('public.localpicks_experiences', 'id'),
  coalesce((select max(id) from public.localpicks_experiences), 1),
  true
);

select setval(
  pg_get_serial_sequence('public.localpicks_hosts', 'id'),
  coalesce((select max(id) from public.localpicks_hosts), 1),
  true
);

-- 4. Upsert 12 verifiable real Pune & Pimpri-Chinchwad attractions
insert into public.localpicks_experiences (
  slug,
  title,
  description,
  host_id,
  category_id,
  area,
  city,
  district,
  address,
  sensitive,
  public_latitude,
  public_longitude,
  area_centroid_latitude,
  area_centroid_longitude,
  cost_inr,
  cost_includes,
  duration_min,
  status,
  capacity,
  off_peak,
  public_meeting,
  official_website,
  opening_hours,
  image_url,
  source_name,
  source_url,
  source_type,
  verified_at,
  data_status,
  is_synthetic,
  is_demo,
  is_published
)
select
  v.slug,
  v.title,
  v.description,
  (select id from public.localpicks_hosts where slug = 'official-maharashtra-public-directory'),
  (select id from public.localpicks_categories where slug = v.category_slug),
  v.area,
  v.city,
  v.district,
  v.address,
  false,
  v.lat,
  v.lng,
  v.lat,
  v.lng,
  v.cost_inr,
  v.cost_includes,
  null,
  'approved',
  null,
  '',
  v.public_meeting,
  v.official_website,
  v.opening_hours,
  null,
  v.source_name,
  v.source_url,
  v.source_type,
  '2026-12-27T00:00:00Z'::timestamptz,
  'verified',
  false,
  false,
  true
from (
  values
    (
      'official-shaniwar-wada-pune',
      'Shaniwar Wada',
      'Historic 18th-century fortification and former seat of the Peshwas of the Maratha Empire, featuring massive defensive walls, gateways, and surviving plinth architecture.',
      'heritage',
      'Shaniwar Peth',
      'Pune',
      'Pune',
      'Shaniwar Peth, Pune, Maharashtra 411030',
      18.5201::double precision,
      73.8531::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check official ASI notice on site',
      'Delhi Darwaza main entrance, Shaniwar Peth',
      'https://asi.nic.in/',
      null::text,
      'Archaeological Survey of India (ASI) & District Pune Official Portal',
      'https://pune.gov.in/',
      'government'
    ),
    (
      'official-aga-khan-palace-pune',
      'Aga Khan Palace',
      'Built in 1892, this nationally significant heritage monument served as an internment site during the Quit India Movement in 1942 and houses memorials to Kasturba Gandhi and Mahadev Desai.',
      'heritage',
      'Yerawada',
      'Pune',
      'Pune',
      'Nagar Road, Kalyani Nagar / Yerawada, Pune, Maharashtra 411006',
      18.5528::double precision,
      73.9011::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check official ASI / site notice',
      'Main heritage gate, Nagar Road',
      'https://asi.nic.in/',
      null::text,
      'Incredible India (Ministry of Tourism) & ASI',
      'https://www.incredibleindia.gov.in/',
      'government'
    ),
    (
      'official-pataleshwar-cave-temple-pune',
      'Pataleshwar Cave Temple',
      'Centrally protected rock-cut temple monument carved directly from basalt stone, listed among Pune’s Grade I heritage landmarks.',
      'heritage',
      'Shivajinagar',
      'Pune',
      'Pune',
      'Jangli Maharaj Road, Shivajinagar, Pune, Maharashtra 411005',
      18.5268::double precision,
      73.8495::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check on site',
      'Temple entrance off Jangli Maharaj Road',
      'https://asi.nic.in/',
      null::text,
      'Archaeological Survey of India (ASI) & PMC Heritage Cell',
      'https://www.pmc.gov.in/',
      'government'
    ),
    (
      'official-raja-dinkar-kelkar-museum-pune',
      'Raja Dinkar Kelkar Museum',
      'Public museum established in 1962 housing a collection of over 20,000 historical Indian artifacts, musical instruments, carved woodwork, and the re-created Mastani Mahal.',
      'museum',
      'Shukrawar Peth',
      'Pune',
      'Pune',
      'No. 1377/78, Kamal Kunj, Bajirao Road, Natu Baag, Shukrawar Peth, Pune, Maharashtra 411002',
      18.51064::double precision,
      73.85437::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check official museum website',
      'Museum main gate, Bajirao Road',
      'https://www.rajakelkarmuseum.org/',
      null::text,
      'Raja Dinkar Kelkar Museum Official Website & Maharashtra Tourism',
      'https://www.rajakelkarmuseum.org/',
      'official-provider'
    ),
    (
      'official-tribal-cultural-museum-pune',
      'Tribal Cultural Museum (TRTI)',
      'Cultural museum operated under the Tribal Research and Training Institute (TRTI), showcasing art, tools, traditions, and heritage of indigenous tribal communities of Maharashtra.',
      'museum',
      'Koregaon Park',
      'Pune',
      'Pune',
      'TRTI Campus, 28 Queens Garden, near Old Circuit House, Koregaon Park Road, Pune, Maharashtra 411001',
      18.52978::double precision,
      73.88600::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check TRTI official portal',
      'TRTI Campus main entrance, Queens Garden',
      'https://trti.maharashtra.gov.in/',
      null::text,
      'Tribal Research and Training Institute (Govt. of Maharashtra)',
      'https://trti.maharashtra.gov.in/',
      'government'
    ),
    (
      'official-pu-la-deshpande-garden-pune',
      'Pu La Deshpande Garden (Pune Okayama Friendship Garden)',
      'Large Japanese-style municipal theme garden managed by the Pune Municipal Corporation Garden Department along Sinhagad Road.',
      'garden',
      'Sinhagad Road',
      'Pune',
      'Pune',
      'Sinhagad Road, Dattawadi, Pune, Maharashtra 411030',
      18.491948::double precision,
      73.835600::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check PMC Garden Department',
      'Main garden gate, Sinhagad Road',
      'https://www.pmc.gov.in/',
      null::text,
      'Pune Municipal Corporation (PMC) Garden Department',
      'https://www.pmc.gov.in/',
      'government'
    ),
    (
      'official-saras-baug-pune',
      'Saras Baug',
      'Historic public garden managed by the Pune Municipal Corporation in Sadashiv Peth, surrounding the temple precinct near Swargate.',
      'garden',
      'Sadashiv Peth',
      'Pune',
      'Pune',
      'Sarasbaug Road, Sadashiv Peth, Pune, Maharashtra 411009',
      18.500830::double precision,
      73.852810::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check PMC Garden Department',
      'Saras Baug entrance near Peshwe Park',
      'https://www.pmc.gov.in/',
      null::text,
      'Pune Municipal Corporation (PMC) Garden Department',
      'https://www.pmc.gov.in/',
      'government'
    ),
    (
      'official-sambhaji-garden-pune',
      'Chhatrapati Sambhaji Raje Garden',
      'Central public park on Jangli Maharaj Road managed by the Pune Municipal Corporation, located near Balgandharva Rang Mandir.',
      'garden',
      'Shivajinagar',
      'Pune',
      'Pune',
      'Jangli Maharaj Road, Shivajinagar, Pune, Maharashtra 411005',
      18.5196::double precision,
      73.8457::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check PMC Garden Department',
      'JM Road main garden gate',
      'https://www.pmc.gov.in/',
      null::text,
      'Pune Municipal Corporation (PMC) Garden Department',
      'https://www.pmc.gov.in/',
      'government'
    ),
    (
      'official-kamala-nehru-park-pune',
      'Kamala Nehru Park',
      'Public neighborhood garden maintained by the Pune Municipal Corporation Garden Department in the Erandwane / Bhandarkar Road area.',
      'garden',
      'Erandwane',
      'Pune',
      'Pune',
      'Bhandarkar Road, Erandwane, Pune, Maharashtra 411004',
      18.516990::double precision,
      73.834810::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check PMC Garden Department',
      'Bhandarkar Road park entrance',
      'https://www.pmc.gov.in/',
      null::text,
      'Pune Municipal Corporation (PMC) Garden Department',
      'https://www.pmc.gov.in/',
      'government'
    ),
    (
      'official-pimpri-chinchwad-science-park',
      'Pimpri Chinchwad Science Park & Planetarium',
      'Public science center jointly established by PCMC and the National Council of Science Museums featuring themed indoor galleries, an outdoor science park, dino park, and planetarium shows.',
      'museum',
      'Pimpri-Chinchwad',
      'Pimpri-Chinchwad',
      'Pune',
      'Science Park Marg, Kalewadi Road, near Auto Cluster Exhibition Center, Indira Nagar, Chinchwad, Pimpri-Chinchwad, Maharashtra 411019',
      18.6403::double precision,
      73.8000::double precision,
      null::numeric(10, 2),
      'Variable package rates — confirm current ticket slab on pcsciencepark.org',
      'Science Park ticket gate near Auto Cluster',
      'https://www.pcsciencepark.org/',
      '10:00 AM – 6:00 PM (Closed Mondays; ticket window closes 5:00 PM)',
      'Pimpri Chinchwad Science Park Official Website (PCMC / NCSM)',
      'https://www.pcsciencepark.org/',
      'government'
    ),
    (
      'official-sinhagad-fort-pune',
      'Sinhagad Fort',
      'Historic Sahyadri hill fort (formerly Kondhana) renowned for the 1670 battle led by Tanaji Malusare and panoramic mountain views overlooking Pune district.',
      'heritage',
      'Sinhagad',
      'Pune',
      'Pune',
      'Sinhagad Ghat Road, Donje, Haveli Taluka, Pune District, Maharashtra',
      18.3657::double precision,
      73.7553::double precision,
      null::numeric(10, 2),
      'Entry/parking charges not verified — check official local signage',
      'Pune Darwaza / main fort approach',
      'https://pune.gov.in/',
      null::text,
      'District Pune Official Government Portal & Incredible India',
      'https://pune.gov.in/',
      'government'
    ),
    (
      'official-shivneri-fort-junnar',
      'Shivneri Fort',
      '17th-century fortified hill citadel near Junnar celebrated as the birthplace of Chhatrapati Shivaji Maharaj.',
      'heritage',
      'Junnar',
      'Junnar',
      'Pune',
      'Shivneri Fort Road, Junnar, Pune District, Maharashtra 410502',
      19.1966::double precision,
      73.8590::double precision,
      null::numeric(10, 2),
      'Entry fee not verified — check official ASI / Pune District notice',
      'Maha Darwaza approach trail, Junnar',
      'https://pune.nic.in/',
      null::text,
      'District Pune Official NIC Portal & Maharashtra Tourism',
      'https://pune.nic.in/',
      'government'
    )
) as v(
  slug,
  title,
  description,
  category_slug,
  area,
  city,
  district,
  address,
  lat,
  lng,
  cost_inr,
  cost_includes,
  public_meeting,
  official_website,
  opening_hours,
  source_name,
  source_url,
  source_type
)
on conflict (slug) do update
  set title = excluded.title,
      description = excluded.description,
      host_id = excluded.host_id,
      category_id = excluded.category_id,
      area = excluded.area,
      city = excluded.city,
      district = excluded.district,
      address = excluded.address,
      sensitive = excluded.sensitive,
      public_latitude = excluded.public_latitude,
      public_longitude = excluded.public_longitude,
      area_centroid_latitude = excluded.area_centroid_latitude,
      area_centroid_longitude = excluded.area_centroid_longitude,
      cost_inr = excluded.cost_inr,
      cost_includes = excluded.cost_includes,
      duration_min = excluded.duration_min,
      status = excluded.status,
      public_meeting = excluded.public_meeting,
      official_website = excluded.official_website,
      opening_hours = excluded.opening_hours,
      source_name = excluded.source_name,
      source_url = excluded.source_url,
      source_type = excluded.source_type,
      verified_at = excluded.verified_at,
      data_status = excluded.data_status,
      is_synthetic = false,
      is_demo = false,
      is_published = true;

-- 5. No rows inserted into localpicks_reviews, localpicks_crowd_observations,
--    or localpicks_saved_experiences — official records carry ZERO synthetic
--    community activity.
