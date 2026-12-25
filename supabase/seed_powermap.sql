-- ============================================================================
-- Phase 2 (Feature #3 — PowerMap) Repeatable Pune Demo Seed Data
-- ============================================================================
-- Contains:
--   - 20 simulated charging locations around Pune (is_demo = true)
--   - 50 simulated community reports (is_demo = true)
--   - 10 country plug compatibility guides (is_demo = true)
-- Safe to re-run repeatedly without creating duplicates.
-- ============================================================================

insert into public.powermap_locations (
  slug,
  name,
  category,
  description,
  address,
  area,
  city,
  latitude,
  longitude,
  socket_types,
  usb_a_available,
  usb_c_available,
  fast_charging_available,
  access_type,
  access_restrictions,
  operating_hours,
  reported_status,
  last_reported_at,
  verification_status,
  is_demo,
  is_published
)
values
  ('kp-spark-roastery-demo', 'Koregaon Spark Café (Demo)', 'Café', 'Fictional neighborhood coffee bar with bench-level AC power strips and USB-C PD ports.', 'Lane 6, Koregaon Park, Pune 411001 (Demo)', 'Koregaon Park', 'Pune', 18.5375, 73.8935, array['Type C', 'Type D', 'Universal'], true, true, true, 'free', 'Free for café patrons; purchase recommended during peak hours.', '07:30 – 22:30 (Demo)', 'working', '2026-12-20T09:15:00Z', 'simulated', true, true),
  ('viman-airgate-charge-bar-demo', 'Lohegaon AirGate Charge Bar (Demo)', 'Airport', 'Fictional departures concourse charging rail with standing counters and phone lockers.', 'New Airport Rd, Lohegaon, Pune 411032 (Demo)', 'Lohegaon / Viman Nagar', 'Pune', 18.5819, 73.9204, array['Type C', 'Type D', 'Type M'], true, true, false, 'free', 'Airside & check-in zones open to ticketed passengers.', '24 hours (Demo)', 'occupied', '2026-12-20T11:30:00Z', 'simulated', true, true),
  ('baner-volt-cowork-demo', 'Baner Volt Cowork Pods (Demo)', 'Coworking', 'Fictional day-pass charging and work pods with surge-protected multi-country outlets.', 'Baner High Street, Baner, Pune 411045 (Demo)', 'Baner', 'Pune', 18.5596, 73.7876, array['Type C', 'Type D', 'Universal'], true, true, true, 'paid', 'Paid hourly pod pass (demo sample rate ₹120/hr).', '08:00 – 21:00 (Demo)', 'working', '2026-12-21T10:00:00Z', 'simulated', true, true),
  ('shivajinagar-rail-power-kiosk-demo', 'Shivajinagar Rail Charge Kiosk (Demo)', 'Transit Hub', 'Fictional commuter charging booth near platform entrance with coin/UPI locker bays.', 'Station Rd, Shivajinagar, Pune 411005 (Demo)', 'Shivajinagar', 'Pune', 18.5322, 73.8515, array['Type C', 'Type D'], true, false, false, 'paid', 'Paid quick-charge locker fee (demo sample rate ₹30/30m).', '05:30 – 23:30 (Demo)', 'working', '2026-12-19T17:45:00Z', 'simulated', true, true),
  ('deccan-lantern-library-demo', 'Deccan Lantern Study Library (Demo)', 'Library', 'Fictional quiet reading hall with desk-side Indian sockets for laptop adapters.', 'Bhandarkar Rd, Deccan Gymkhana, Pune 411004 (Demo)', 'Deccan Gymkhana', 'Pune', 18.5189, 73.8358, array['Type D', 'Type M'], false, false, false, 'free', 'Visitor reading pass required at reception.', '08:30 – 20:00 (Demo)', 'working', '2026-12-18T14:20:00Z', 'simulated', true, true),
  ('camp-bazaar-charge-lounge-demo', 'Camp MG Power Lounge (Demo)', 'Public Lounge', 'Fictional indoor waiting lounge offering high-wattage USB-C laptop charging stations.', 'MG Road, Camp, Pune 411001 (Demo)', 'Camp / MG Road', 'Pune', 18.5152, 73.8788, array['Type C', 'Type D', 'Universal'], true, true, true, 'paid', 'Paid lounge entry (demo sample rate ₹80/hr).', '09:00 – 21:30 (Demo)', 'occupied', '2026-12-21T16:10:00Z', 'simulated', true, true),
  ('fc-road-night-owl-cafe-demo', 'FC Road NightOwl Espresso (Demo)', 'Café', 'Fictional student café with wall outlets along booth seating for laptops and tablets.', 'Fergusson College Rd, Pune 411004 (Demo)', 'FC Road', 'Pune', 18.5231, 73.8419, array['Type C', 'Type D'], true, false, false, 'free', 'Free with beverage order; 2-hour limit when busy.', '08:00 – 23:30 (Demo)', 'occupied', '2026-12-20T19:00:00Z', 'simulated', true, true),
  ('hinjewadi-circuit-hub-demo', 'Hinjewadi Circuit Tech Café (Demo)', 'Café', 'Fictional IT-corridor café equipped with under-table power rails at every booth.', 'Phase 1 Rd, Hinjewadi, Pune 411057 (Demo)', 'Hinjewadi', 'Pune', 18.5919, 73.7394, array['Type C', 'Type D', 'Universal'], true, true, true, 'free', 'Open to café guests; power backup during grid dips.', '08:00 – 22:00 (Demo)', 'working', '2026-12-22T08:40:00Z', 'simulated', true, true),
  ('kothrud-metro-power-bay-demo', 'Kothrud Metro Concourse Power Bay (Demo)', 'Transit Hub', 'Fictional metro concourse pillar with public USB-A and Type C charging shelves.', 'Paud Rd, Kothrud, Pune 411038 (Demo)', 'Kothrud', 'Pune', 18.5078, 73.8082, array['Type C', 'Type D'], true, true, false, 'free', 'Public concourse access; 45-minute courtesy limit.', '06:00 – 22:30 (Demo)', 'unknown', '2026-12-16T12:15:00Z', 'simulated', true, true),
  ('aundh-atrium-mall-deck-demo', 'Aundh Atrium Mall Charge Deck (Demo)', 'Mall', 'Fictional third-floor food court charging bar with universal and USB-C ports.', 'ITI Rd, Aundh, Pune 411007 (Demo)', 'Aundh', 'Pune', 18.5602, 73.8072, array['Type C', 'Type D', 'Universal'], true, true, true, 'free', 'Open to mall visitors during shopping hours.', '10:30 – 22:30 (Demo)', 'working', '2026-12-21T13:20:00Z', 'simulated', true, true),
  ('wakad-gateway-hotel-lobby-demo', 'Wakad Gateway Transit Hotel Lobby (Demo)', 'Hotel', 'Fictional expressway hotel lobby lounge with work tables and surge-protected outlets.', 'Wakad Rd, Wakad, Pune 411057 (Demo)', 'Wakad', 'Pune', 18.5985, 73.7618, array['Type C', 'Type D', 'Type M'], true, true, false, 'free', 'Available for hotel guests and lobby café visitors.', '24 hours (Demo)', 'working', '2026-12-19T21:05:00Z', 'simulated', true, true),
  ('kalyani-nagar-green-cafe-demo', 'Kalyani Courtyard Charge Café (Demo)', 'Café', 'Fictional garden workspace café with indoor power strips and fast USB-C adapters.', 'Central Ave, Kalyani Nagar, Pune 411006 (Demo)', 'Kalyani Nagar', 'Pune', 18.5469, 73.9033, array['Type C', 'Type D'], true, true, true, 'free', 'Indoor seating outlets free with any order.', '08:00 – 22:00 (Demo)', 'working', '2026-12-22T10:30:00Z', 'simulated', true, true),
  ('viman-phoenix-charge-hub-demo', 'Viman Mall Recharge Corner (Demo)', 'Mall', 'Fictional atrium seating pod with coin-free USB-A kiosks and laptop AC sockets.', 'Nagar Rd, Viman Nagar, Pune 411014 (Demo)', 'Viman Nagar', 'Pune', 18.5621, 73.9168, array['Type C', 'Type D'], true, false, false, 'paid', 'Paid fast-charge kiosk available (demo ₹50/hr); standard USB-A free.', '11:00 – 22:00 (Demo)', 'occupied', '2026-12-21T18:45:00Z', 'simulated', true, true),
  ('swargate-bus-charge-station-demo', 'Swargate Bus Terminal Charge Point (Demo)', 'Transit Hub', 'Fictional intercity bus waiting hall charging locker and wall socket bank.', 'Jedhe Chowk, Swargate, Pune 411042 (Demo)', 'Swargate', 'Pune', 18.5018, 73.8636, array['Type D', 'Type M'], true, false, false, 'paid', 'Paid attended locker charging (demo sample rate ₹25/hr).', '05:00 – 23:59 (Demo)', 'unknown', '2026-12-15T09:50:00Z', 'simulated', true, true),
  ('hadapsar-magarpatta-cowork-demo', 'Magarpatta PowerGrid Desk Hub (Demo)', 'Coworking', 'Fictional business-park day lounge with dedicated 65W USB-C PD ports at desks.', 'Magarpatta Rd, Hadapsar, Pune 411028 (Demo)', 'Hadapsar / Magarpatta', 'Pune', 18.5138, 73.9272, array['Type C', 'Type D', 'Universal'], true, true, true, 'paid', 'Visitor day pass required (demo sample rate ₹200/day).', '08:00 – 21:00 (Demo)', 'working', '2026-12-22T11:15:00Z', 'simulated', true, true),
  ('kharadi-eohub-lounge-demo', 'Kharadi Ion Charge Lounge (Demo)', 'Public Lounge', 'Fictional transit and work lounge offering fast PD charging and multi-plug stations.', 'EON Free Zone Rd, Kharadi, Pune 411014 (Demo)', 'Kharadi', 'Pune', 18.5515, 73.9498, array['Type C', 'Type D', 'Universal'], true, true, true, 'free', 'Lobby lounge free; quiet booths require registration.', '07:00 – 22:00 (Demo)', 'working', '2026-12-20T15:10:00Z', 'simulated', true, true),
  ('sb-road-pavilion-library-demo', 'SB Road Civic Study & Power Room (Demo)', 'Library', 'Fictional academic reading room with shared wall outlets along study benches.', 'Senapati Bapat Rd, Pune 411016 (Demo)', 'Senapati Bapat Road', 'Pune', 18.5312, 73.8295, array['Type D'], false, false, false, 'free', 'Student or visitor day registration required.', '09:00 – 20:00 (Demo)', 'unknown', '2026-12-14T16:40:00Z', 'simulated', true, true),
  ('bund-garden-riverfront-hotel-demo', 'Bund Garden RiverView Hotel Lounge (Demo)', 'Hotel', 'Fictional riverfront hotel café lobby with Type C/D outlets under leather banquettes.', 'Bund Garden Rd, Pune 411001 (Demo)', 'Bund Garden', 'Pune', 18.5405, 73.8825, array['Type C', 'Type D', 'Type M'], true, true, false, 'free', 'Lobby lounge open to café patrons and checked-in guests.', '24 hours (Demo)', 'working', '2026-12-21T20:20:00Z', 'simulated', true, true),
  ('katraj-south-transit-cafe-demo', 'Katraj South Gate Pitstop Café (Demo)', 'Café', 'Fictional highway-edge café with reliable backup inverter outlets for travelers.', 'Satara Rd, Katraj, Pune 411046 (Demo)', 'Katraj', 'Pune', 18.4529, 73.8588, array['Type C', 'Type D'], true, false, false, 'free', 'Outlets near counter free for dining travelers.', '06:30 – 22:00 (Demo)', 'working', '2026-12-19T12:00:00Z', 'simulated', true, true),
  ('pune-jn-heritage-waiting-demo', 'Pune Junction Concourse Charge Hall (Demo)', 'Transit Hub', 'Fictional main rail concourse charging hall with monitored AC outlets and USB ports.', 'Raja Bahadur Mill Rd, Sangamwadi, Pune 411001 (Demo)', 'Pune Junction / Sangamwadi', 'Pune', 18.5289, 73.8744, array['Type C', 'Type D', 'Type M'], true, true, false, 'paid', 'Paid AC executive waiting hall entry (demo ₹40/hr).', '24 hours (Demo)', 'occupied', '2026-12-22T07:55:00Z', 'simulated', true, true)
on conflict (slug) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  address = excluded.address,
  area = excluded.area,
  city = excluded.city,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  socket_types = excluded.socket_types,
  usb_a_available = excluded.usb_a_available,
  usb_c_available = excluded.usb_c_available,
  fast_charging_available = excluded.fast_charging_available,
  access_type = excluded.access_type,
  access_restrictions = excluded.access_restrictions,
  operating_hours = excluded.operating_hours,
  reported_status = excluded.reported_status,
  last_reported_at = excluded.last_reported_at,
  verification_status = excluded.verification_status,
  is_demo = excluded.is_demo,
  is_published = excluded.is_published;

-- ----------------------------------------------------------------------------
-- 50 Simulated Community Reports across the 20 Pune locations
-- ----------------------------------------------------------------------------
with seed_reports (id, location_slug, reporter_label, status, note, ports_working_count, reported_at) as (
  values
    ('20000000-0000-4000-8000-000000000001'::uuid, 'kp-spark-roastery-demo', 'Demo Traveler A', 'working', 'All 6 USB-C outlets along the window bench worked cleanly.', 6, '2026-12-20T09:15:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000002'::uuid, 'kp-spark-roastery-demo', 'Demo Traveler B', 'working', 'Fast PD charged my laptop without adaptor issues.', 4, '2026-12-18T15:30:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000003'::uuid, 'kp-spark-roastery-demo', 'Demo Traveler C', 'occupied', 'Afternoon rush filled every outlet table.', 6, '2026-12-16T17:10:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000004'::uuid, 'viman-airgate-charge-bar-demo', 'Demo Traveler D', 'occupied', 'Departure bank was full during evening bank of flights.', 8, '2026-12-20T11:30:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000005'::uuid, 'viman-airgate-charge-bar-demo', 'Demo Traveler E', 'working', 'Two USB-C ports near Gate 3 were free.', 5, '2026-12-19T06:40:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000006'::uuid, 'viman-airgate-charge-bar-demo', 'Demo Traveler F', 'working', 'Standard Type D socket worked fine.', 4, '2026-12-17T13:20:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000007'::uuid, 'baner-volt-cowork-demo', 'Demo Traveler G', 'working', 'Dedicated 65W USB-C and universal sockets at every pod.', 12, '2026-12-21T10:00:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000008'::uuid, 'baner-volt-cowork-demo', 'Demo Traveler H', 'working', 'Quiet pods with working surge strips.', 10, '2026-12-19T14:00:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000009'::uuid, 'baner-volt-cowork-demo', 'Demo Traveler I', 'working', 'Reliable backup power during brief outage.', 12, '2026-12-17T11:15:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000010'::uuid, 'shivajinagar-rail-power-kiosk-demo', 'Demo Traveler J', 'working', 'Locker bays 1-4 charged quickly.', 4, '2026-12-19T17:45:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000011'::uuid, 'shivajinagar-rail-power-kiosk-demo', 'Demo Traveler K', 'occupied', 'All 6 lockers in use before express arrival.', 6, '2026-12-18T08:15:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000012'::uuid, 'shivajinagar-rail-power-kiosk-demo', 'Demo Traveler L', 'working', 'USB-A port worked with my cable.', 5, '2026-12-15T19:00:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000013'::uuid, 'deccan-lantern-library-demo', 'Demo Traveler M', 'working', 'Desk Type D sockets active along north wall.', 8, '2026-12-18T14:20:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000014'::uuid, 'deccan-lantern-library-demo', 'Demo Traveler N', 'working', 'Quiet desks, bring your own wall brick.', 8, '2026-12-16T11:00:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000015'::uuid, 'camp-bazaar-charge-lounge-demo', 'Demo Traveler O', 'occupied', 'Peak shopping hours; waitlist for charging booths.', 6, '2026-12-21T16:10:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000016'::uuid, 'camp-bazaar-charge-lounge-demo', 'Demo Traveler P', 'working', 'Fast USB-C booth worked well in morning.', 6, '2026-12-19T10:25:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000017'::uuid, 'camp-bazaar-charge-lounge-demo', 'Demo Traveler Q', 'working', 'Clean air-conditioned lounge with Type C/D sockets.', 5, '2026-12-16T13:50:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000018'::uuid, 'fc-road-night-owl-cafe-demo', 'Demo Traveler R', 'occupied', 'Evening study crowd occupied all wall booths.', 4, '2026-12-20T19:00:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000019'::uuid, 'fc-road-night-owl-cafe-demo', 'Demo Traveler S', 'working', 'Morning sockets empty and working.', 4, '2026-12-18T09:30:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000020'::uuid, 'fc-road-night-owl-cafe-demo', 'Demo Traveler T', 'working', 'One loose wall outlet on left side; right side fine.', 3, '2026-12-15T14:40:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000021'::uuid, 'hinjewadi-circuit-hub-demo', 'Demo Traveler U', 'working', 'Under-table power rails working at all booths.', 10, '2026-12-22T08:40:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000022'::uuid, 'hinjewadi-circuit-hub-demo', 'Demo Traveler V', 'working', 'Universal plug accepted EU laptop charger cleanly.', 10, '2026-12-20T12:15:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000023'::uuid, 'hinjewadi-circuit-hub-demo', 'Demo Traveler W', 'occupied', 'Lunch hour busy but ports functional.', 9, '2026-12-18T13:10:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000024'::uuid, 'kothrud-metro-power-bay-demo', 'Demo Traveler X', 'unknown', 'Pillar panel looked powered off during maintenance check.', 0, '2026-12-16T12:15:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000025'::uuid, 'kothrud-metro-power-bay-demo', 'Demo Traveler Y', 'working', 'Two USB-A slots worked earlier in the week.', 2, '2026-12-13T18:05:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000026'::uuid, 'aundh-atrium-mall-deck-demo', 'Demo Traveler Z', 'working', 'Food court charging bar had 4 free USB-C ports.', 8, '2026-12-21T13:20:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000027'::uuid, 'aundh-atrium-mall-deck-demo', 'Demo Traveler A2', 'working', 'Universal AC socket charged laptop at full speed.', 7, '2026-12-19T16:45:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000028'::uuid, 'aundh-atrium-mall-deck-demo', 'Demo Traveler B2', 'occupied', 'Sunday crowd took all stools.', 8, '2026-12-17T19:20:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000029'::uuid, 'wakad-gateway-hotel-lobby-demo', 'Demo Traveler C2', 'working', 'Lobby communal table outlets worked late night.', 6, '2026-12-19T21:05:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000030'::uuid, 'wakad-gateway-hotel-lobby-demo', 'Demo Traveler D2', 'working', 'Type M socket handled heavy laptop brick.', 6, '2026-12-17T08:50:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000031'::uuid, 'kalyani-nagar-green-cafe-demo', 'Demo Traveler E2', 'working', 'Power strips along indoor wall all live.', 8, '2026-12-22T10:30:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000032'::uuid, 'kalyani-nagar-green-cafe-demo', 'Demo Traveler F2', 'working', 'Fast USB-C port worked for phone and tablet.', 7, '2026-12-20T11:45:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000033'::uuid, 'viman-phoenix-charge-hub-demo', 'Demo Traveler G2', 'occupied', 'Evening mall traffic filled every charging seat.', 6, '2026-12-21T18:45:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000034'::uuid, 'viman-phoenix-charge-hub-demo', 'Demo Traveler H2', 'working', 'Free USB-A tower worked fine at noon.', 4, '2026-12-19T12:20:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000035'::uuid, 'viman-phoenix-charge-hub-demo', 'Demo Traveler I2', 'working', 'Paid fast-charge kiosk available with UPI.', 6, '2026-12-16T15:10:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000036'::uuid, 'swargate-bus-charge-station-demo', 'Demo Traveler J2', 'unknown', 'Attendant stepped away; unsure which bays were active.', 2, '2026-12-15T09:50:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000037'::uuid, 'swargate-bus-charge-station-demo', 'Demo Traveler K2', 'working', 'Locker 3 charged phone safely before bus boarding.', 4, '2026-12-13T17:30:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000038'::uuid, 'hadapsar-magarpatta-cowork-demo', 'Demo Traveler L2', 'working', '65W USB-C PD ports at open desks tested clean.', 14, '2026-12-22T11:15:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000039'::uuid, 'hadapsar-magarpatta-cowork-demo', 'Demo Traveler M2', 'working', 'Universal outlets compatible with US 2-pin plugs.', 14, '2026-12-19T14:55:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000040'::uuid, 'kharadi-eohub-lounge-demo', 'Demo Traveler N2', 'working', 'Lobby benches have dual USB-C/AC boxes.', 8, '2026-12-20T15:10:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000041'::uuid, 'kharadi-eohub-lounge-demo', 'Demo Traveler O2', 'working', 'All sockets functional during afternoon work.', 8, '2026-12-18T16:00:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000042'::uuid, 'sb-road-pavilion-library-demo', 'Demo Traveler P2', 'unknown', 'Only half the wall strip seemed switched on.', 3, '2026-12-14T16:40:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000043'::uuid, 'sb-road-pavilion-library-demo', 'Demo Traveler Q2', 'working', 'East wall outlets worked for my laptop.', 4, '2026-12-12T11:25:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000044'::uuid, 'bund-garden-riverfront-hotel-demo', 'Demo Traveler R2', 'working', 'Banquette outlets working smoothly in the evening.', 6, '2026-12-21T20:20:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000045'::uuid, 'bund-garden-riverfront-hotel-demo', 'Demo Traveler S2', 'working', 'Good Type C/D wall sockets near lobby coffee counter.', 6, '2026-12-19T09:10:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000046'::uuid, 'katraj-south-transit-cafe-demo', 'Demo Traveler T2', 'working', 'Counter strip worked during brief power fluctuation.', 3, '2026-12-19T12:00:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000047'::uuid, 'katraj-south-transit-cafe-demo', 'Demo Traveler U2', 'working', 'Type D plug fit tightly without sparking.', 3, '2026-12-16T08:30:00Z'::timestamptz),

    ('20000000-0000-4000-8000-000000000048'::uuid, 'pune-jn-heritage-waiting-demo', 'Demo Traveler V2', 'occupied', 'Morning train rush filled every AC outlet in waiting hall.', 8, '2026-12-22T07:55:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000049'::uuid, 'pune-jn-heritage-waiting-demo', 'Demo Traveler W2', 'working', 'USB ports near ticket window 2 worked fine.', 6, '2026-12-20T14:15:00Z'::timestamptz),
    ('20000000-0000-4000-8000-000000000050'::uuid, 'pune-jn-heritage-waiting-demo', 'Demo Traveler X2', 'occupied', 'Busy evening departure window.', 7, '2026-12-18T19:45:00Z'::timestamptz)
)
insert into public.powermap_reports (
  id,
  location_id,
  user_id,
  reporter_label,
  status,
  note,
  ports_working_count,
  verification_status,
  is_demo,
  is_published,
  reported_at
)
select
  sr.id,
  l.id,
  null,
  sr.reporter_label,
  sr.status,
  sr.note,
  sr.ports_working_count,
  'simulated',
  true,
  true,
  sr.reported_at
from seed_reports sr
join public.powermap_locations l on l.slug = sr.location_slug
on conflict (id) do update set
  location_id = excluded.location_id,
  reporter_label = excluded.reporter_label,
  status = excluded.status,
  note = excluded.note,
  ports_working_count = excluded.ports_working_count,
  verification_status = excluded.verification_status,
  is_demo = excluded.is_demo,
  is_published = excluded.is_published,
  reported_at = excluded.reported_at;

-- ----------------------------------------------------------------------------
-- 10 Country Plug Compatibility Guides (Demo Reference)
-- ----------------------------------------------------------------------------
insert into public.country_plug_guides (
  country_code,
  country_name,
  plug_types,
  voltage,
  frequency,
  adapter_needed_from_india,
  adapter_notes,
  is_demo,
  is_published
)
values
  ('IN', 'India', array['Type C', 'Type D', 'Type M'], '230 V', '50 Hz', false, 'Standard Indian 3-pin (Type D/M) and 2-pin Europlug (Type C) outlets.', true, true),
  ('US', 'United States', array['Type A', 'Type B'], '120 V', '60 Hz', true, 'Requires Type A/B adapter; confirm laptop/phone chargers support 100-240V dual voltage.', true, true),
  ('GB', 'United Kingdom', array['Type G'], '230 V', '50 Hz', true, 'Requires Type G rectangular 3-pin UK adapter with built-in fuse.', true, true),
  ('JP', 'Japan', array['Type A', 'Type B'], '100 V', '50 / 60 Hz', true, '100V grid; ungrounded Type A outlets are common—carry a 2-pin adapter and check dual-voltage.', true, true),
  ('DE', 'Germany', array['Type C', 'Type F'], '230 V', '50 Hz', true, '2-pin Type C plugs often fit; grounded Type D/M plugs require a Type F Schuko adapter.', true, true),
  ('AE', 'United Arab Emirates', array['Type G'], '230 V', '50 Hz', true, 'UK-style Type G sockets are standard across hotels and airports.', true, true),
  ('SG', 'Singapore', array['Type G'], '230 V', '50 Hz', true, 'Standard Type G 3-pin sockets; many airports also offer USB-A/C ports.', true, true),
  ('AU', 'Australia', array['Type I'], '230 V', '50 Hz', true, 'Requires angled flat-pin Type I adapter; voltage matches India.', true, true),
  ('TH', 'Thailand', array['Type A', 'Type B', 'Type C', 'Type O'], '230 V', '50 Hz', true, 'Hybrid outlets often accept Type C 2-pin plugs, though a universal adapter is safest for 3-pin plugs.', true, true),
  ('FR', 'France', array['Type C', 'Type E'], '230 V', '50 Hz', true, 'Type E outlets use a protruding earth pin; Type C 2-pin fits, 3-pin Indian plugs need Type E adapter.', true, true)
on conflict (country_code) do update set
  country_name = excluded.country_name,
  plug_types = excluded.plug_types,
  voltage = excluded.voltage,
  frequency = excluded.frequency,
  adapter_needed_from_india = excluded.adapter_needed_from_india,
  adapter_notes = excluded.adapter_notes,
  is_demo = excluded.is_demo,
  is_published = excluded.is_published;
