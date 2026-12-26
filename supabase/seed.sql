-- Travelerly Phase 1 Demo Seed Data (Pune)
-- All places use invented names and is_demo = true.
-- Never attach invented facts to real, named places.

insert into public.sources (id, name, type, url, licence, fetched_at)
values
  ('10000000-0000-4000-8000-000000000001', 'Travelerly Demo Field Check', 'demo_manual', null, 'Demo Data Only', '2026-12-10T09:00:00Z'),
  ('10000000-0000-4000-8000-000000000002', 'Demo Community Submission', 'community_unverified', null, 'Demo Data Only', '2026-12-18T14:30:00Z'),
  ('10000000-0000-4000-8000-000000000003', 'Travelerly Admin-Verified Community Report', 'community_verified', null, 'CC-BY-4.0', '2026-12-20T10:00:00Z')
on conflict (id) do nothing;

insert into public.places (id, type, name, address, city, state, location, is_demo)
values
  (
    '20000000-0000-4000-8000-000000000001',
    'wifi',
    'Deccan Courtyard Cafe (Demo)',
    '14 Lane 3, Demo FC Road, Shivajinagar',
    'Pune',
    'Maharashtra',
    st_setsrid(st_makepoint(73.8415, 18.5236), 4326)::geography,
    true
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'doctor',
    'Banyan Care Clinic (Demo)',
    '88 Demo Prabhat Road, Erandwane',
    'Pune',
    'Maharashtra',
    st_setsrid(st_makepoint(73.8331, 18.5138), 4326)::geography,
    true
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    'charging',
    'Swargate Transit Lounge (Demo)',
    'Bay 2, Demo South Concourse, Swargate',
    'Pune',
    'Maharashtra',
    st_setsrid(st_makepoint(73.8582, 18.5018), 4326)::geography,
    true
  ),
  (
    '20000000-0000-4000-8000-000000000004',
    'access',
    'Wada Heritage Library (Demo)',
    '22 Demo Laxmi Path, Sadashiv Peth',
    'Pune',
    'Maharashtra',
    st_setsrid(st_makepoint(73.8479, 18.5112), 4326)::geography,
    true
  ),
  (
    '20000000-0000-4000-8000-000000000005',
    'wifi',
    'Kalyani Veranda Roasters (Demo)',
    '7 Demo North Main, Koregaon Park',
    'Pune',
    'Maharashtra',
    st_setsrid(st_makepoint(73.8935, 18.5362), 4326)::geography,
    true
  ),
  (
    '20000000-0000-4000-8000-000000000006',
    'doctor',
    'Sahyadri Women & Travel Clinic (Demo)',
    '41 Demo Bhandarkar Lane, Deccan',
    'Pune',
    'Maharashtra',
    st_setsrid(st_makepoint(73.8364, 18.5194), 4326)::geography,
    true
  )
on conflict (id) do nothing;

insert into public.facts (id, place_id, key, value, unit, status, source_id, checked_at)
values
  -- Deccan Courtyard Cafe (WiFi + Access + Charging)
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'download_mbps', '42'::jsonb, 'Mbps', 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'sign_in', '"Password from counter"'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', 'paid', 'false'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001', 'step_free', 'true'::jsonb, null, 'needs_verification', '10000000-0000-4000-8000-000000000002', '2026-12-18T14:30:00Z'),
  ('30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000001', 'lift', 'null'::jsonb, null, 'unknown', null, null),
  ('30000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000001', 'socket_type', '"Type D / USB-C"'::jsonb, null, 'needs_verification', '10000000-0000-4000-8000-000000000002', '2026-12-18T14:30:00Z'),

  -- Banyan Care Clinic (Doctor + Access)
  ('30000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000002', 'speciality', '"General Medicine"'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000002', 'languages', '["English","Marathi","Hindi"]'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000002', 'fee_min', '400'::jsonb, 'INR', 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000002', 'fee_max', '700'::jsonb, 'INR', 'needs_verification', '10000000-0000-4000-8000-000000000002', '2026-12-18T14:30:00Z'),
  ('30000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000002', 'cashless', 'true'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000002', 'ramp', 'true'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000002', 'accessible_toilet', 'null'::jsonb, null, 'unknown', null, null),

  -- Swargate Transit Lounge (Charging + Access)
  ('30000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000003', 'socket_type', '"Type D & C"'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000003', 'count', '8'::jsonb, 'ports', 'needs_verification', '10000000-0000-4000-8000-000000000002', '2026-12-18T14:30:00Z'),
  ('30000000-0000-4000-8000-000000000016', '20000000-0000-4000-8000-000000000003', 'working', '6'::jsonb, 'ports', 'needs_verification', '10000000-0000-4000-8000-000000000002', '2026-12-18T14:30:00Z'),
  ('30000000-0000-4000-8000-000000000017', '20000000-0000-4000-8000-000000000003', 'step_free', 'true'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),

  -- Wada Heritage Library (Access + WiFi)
  ('30000000-0000-4000-8000-000000000018', '20000000-0000-4000-8000-000000000004', 'step_free', 'false'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000019', '20000000-0000-4000-8000-000000000004', 'ramp', 'true'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000020', '20000000-0000-4000-8000-000000000004', 'lift', 'true'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000021', '20000000-0000-4000-8000-000000000004', 'accessible_toilet', 'true'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000022', '20000000-0000-4000-8000-000000000004', 'door_width_cm', '92'::jsonb, 'cm', 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000023', '20000000-0000-4000-8000-000000000004', 'parking', 'true'::jsonb, null, 'needs_verification', '10000000-0000-4000-8000-000000000002', '2026-12-18T14:30:00Z'),

  -- Kalyani Veranda Roasters (WiFi)
  ('30000000-0000-4000-8000-000000000024', '20000000-0000-4000-8000-000000000005', 'download_mbps', 'null'::jsonb, 'Mbps', 'unknown', null, null),
  ('30000000-0000-4000-8000-000000000025', '20000000-0000-4000-8000-000000000005', 'sign_in', '"SMS OTP"'::jsonb, null, 'needs_verification', '10000000-0000-4000-8000-000000000002', '2026-12-18T14:30:00Z'),
  ('30000000-0000-4000-8000-000000000026', '20000000-0000-4000-8000-000000000005', 'paid', 'false'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000027', '20000000-0000-4000-8000-000000000005', 'lift', 'null'::jsonb, null, 'unknown', null, null),

  -- Sahyadri Women & Travel Clinic (Doctor)
  ('30000000-0000-4000-8000-000000000028', '20000000-0000-4000-8000-000000000006', 'speciality', '"Gynaecology & Travel Health"'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000029', '20000000-0000-4000-8000-000000000006', 'languages', '["English","Hindi","Marathi","French"]'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000030', '20000000-0000-4000-8000-000000000006', 'fee_min', '600'::jsonb, 'INR', 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000031', '20000000-0000-4000-8000-000000000006', 'fee_max', '900'::jsonb, 'INR', 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000032', '20000000-0000-4000-8000-000000000006', 'cashless', 'false'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z'),
  ('30000000-0000-4000-8000-000000000033', '20000000-0000-4000-8000-000000000006', 'step_free', 'true'::jsonb, null, 'verified', '10000000-0000-4000-8000-000000000001', '2026-12-10T09:00:00Z')
on conflict (id) do nothing;
