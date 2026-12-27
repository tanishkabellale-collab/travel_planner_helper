-- ============================================================================
-- Official Multi-State Seed Script: Local Experiences (60 Attractions, 6 States)
-- ============================================================================
-- Prerequisites:
--   1. Migration 007 (202612250007_localpicks_schema_rls_and_postgis.sql)
--   2. Migration 008 (202612270001_localpicks_official_provenance.sql)
--   3. Migration 009 (202612270002_localpicks_multistate_support.sql)
--
-- Coverage (10 verified official attractions per state = 60 total):
--   - maharashtra      (Mumbai/Konkan, Western MH, North MH, Marathwada, Vidarbha)
--   - assam            (Lower, Upper, Central, Hill regions)
--   - uttar-pradesh    (Agra/Braj, Awadh, Purvanchal, Bundelkhand)
--   - rajasthan        (Dhundhar, Mewar, Marwar, Hadoti, Eastern RJ)
--   - himachal-pradesh (Shimla, Kangra, Kullu/Manali, Spiti, Chamba)
--   - kerala           (North Malabar, Central, Backwaters, Highlands, South)
--
-- Data Integrity Rules:
--   - 100% idempotent via ON CONFLICT (slug) DO UPDATE (zero duplicates).
--   - Reuses existing 'official-shaniwar-wada-pune' & 'official-aga-khan-palace-pune' slugs.
--   - Does NOT delete existing synthetic demo rows or earlier official Pune/PCMC rows.
--   - ZERO fake reviews, ratings, crowd observations, entry fees, or opening hours.
--   - Verified date: 2026-12-27.
-- ============================================================================

-- 1. System-owned institutional directory placeholder (NOT a private host)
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
  'System-owned reference record used exclusively to link official government and public institutional attractions across India (no private host implied).',
  'National Directory',
  false,
  false,
  true
)
on conflict (slug) do update
  set display_name = excluded.display_name,
      bio = excluded.bio,
      is_synthetic = false,
      is_demo = false,
      is_published = true
  where localpicks_hosts.is_synthetic = false
    and localpicks_hosts.is_demo = false;

-- 2. Ensure extra public-attraction categories exist (preserves existing IDs 1..10)
--    Prerequisite: supabase/seed_localpicks.sql (creates core categories & syncs sequences)
insert into public.localpicks_categories (slug, name, is_published)
values
  ('museum', 'Museum', true),
  ('garden', 'Garden', true)
on conflict (slug) do nothing;

-- 3. Upsert 60 official attractions (10 per state)
insert into public.localpicks_experiences (
  slug,
  title,
  description,
  host_id,
  category_id,
  state,
  district,
  area,
  city,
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
  v.state,
  v.district,
  v.area,
  v.city,
  v.address,
  false,
  v.lat,
  v.lng,
  v.lat,
  v.lng,
  null::numeric(10, 2),
  'Entry fee not verified — check official source portal before visiting',
  null::integer,
  'approved',
  null::integer,
  '',
  v.public_meeting,
  v.official_website,
  null::text,
  null::text,
  v.source_name,
  v.source_url,
  'government',
  '2026-12-27T00:00:00Z'::timestamptz,
  'verified',
  false,
  false,
  true
from (
  values
    -- ===================== MAHARASHTRA (10, ALL 5 REGIONS) =====================
    ('official-ajanta-caves-mh', 'Ajanta Caves', 'UNESCO World Heritage rock-cut Buddhist cave monuments famed for ancient murals and sculpted sanctuaries along the Waghora river bend.', 'heritage', 'maharashtra', 'Chhatrapati Sambhajinagar', 'Ajanta', 'Ajanta', 'Ajanta Caves, Chhatrapati Sambhajinagar District, Maharashtra', 20.5533::double precision, 75.7003::double precision, 'ASI visitor gate, Ajanta', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI) & Maharashtra Tourism', 'https://www.maharashtratourism.gov.in/'),
    ('official-ellora-caves-mh', 'Ellora Caves', 'UNESCO World Heritage complex of Buddhist, Hindu, and Jain rock-cut temples, including the monolithic Kailasa Temple.', 'heritage', 'maharashtra', 'Chhatrapati Sambhajinagar', 'Verul', 'Ellora', 'Ellora Caves, Verul, Chhatrapati Sambhajinagar District, Maharashtra', 20.0225::double precision, 75.1742::double precision, 'ASI main entrance, Ellora', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI) & Maharashtra Tourism', 'https://www.maharashtratourism.gov.in/'),
    ('official-elephanta-caves-mh', 'Elephanta Caves', 'Island rock-cut temple complex in Mumbai Harbour dedicated to Shiva, designated a UNESCO World Heritage monument.', 'heritage', 'maharashtra', 'Raigad', 'Gharapuri Island', 'Mumbai', 'Gharapuri Island, Mumbai Harbour, Maharashtra', 18.9627::double precision, 72.9317::double precision, 'Gharapuri ferry jetty entrance', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI) & Incredible India', 'https://www.incredibleindia.gov.in/'),
    ('official-tarkarli-beach-mh', 'Tarkarli Beach', 'Konkan coastal stretch known for clear shoreline waters near the Karli River estuary in Sindhudurg district.', 'nature', 'maharashtra', 'Sindhudurg', 'Tarkarli', 'Malvan', 'Tarkarli, Malvan Taluka, Sindhudurg District, Maharashtra', 16.0565::double precision, 73.4688::double precision, 'Tarkarli shoreline public access', 'https://www.maharashtratourism.gov.in/', 'Directorate of Tourism, Government of Maharashtra', 'https://www.maharashtratourism.gov.in/'),
    ('official-shaniwar-wada-pune', 'Shaniwar Wada', 'Historic 18th-century fortification and former seat of the Peshwas of the Maratha Empire in Pune.', 'heritage', 'maharashtra', 'Pune', 'Shaniwar Peth', 'Pune', 'Shaniwar Peth, Pune, Maharashtra 411030', 18.5201::double precision, 73.8531::double precision, 'Delhi Darwaza main entrance', 'https://asi.nic.in/', 'ASI & District Pune Official Portal', 'https://pune.gov.in/'),
    ('official-aga-khan-palace-pune', 'Aga Khan Palace', '1892 heritage landmark associated with the Quit India Movement, housing memorials to Kasturba Gandhi and Mahadev Desai.', 'heritage', 'maharashtra', 'Pune', 'Yerawada', 'Pune', 'Nagar Road, Yerawada, Pune, Maharashtra 411006', 18.5528::double precision, 73.9011::double precision, 'Main heritage gate, Nagar Road', 'https://asi.nic.in/', 'ASI & Incredible India (Ministry of Tourism)', 'https://www.incredibleindia.gov.in/'),
    ('official-panhala-fort-mh', 'Panhala Fort', 'Historic Sahyadri hill fort in Kolhapur district featuring massive ramparts, bastions, and Maratha heritage gateways.', 'heritage', 'maharashtra', 'Kolhapur', 'Panhala', 'Panhala', 'Panhala Fort, Kolhapur District, Maharashtra', 16.8089::double precision, 74.1092::double precision, 'Panhala hill fort entrance', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-trimbakeshwar-mh', 'Trimbakeshwar Shiva Temple', 'Prominent ancient pilgrimage temple near the origin of the Godavari River at the foothills of the Brahmagiri hills.', 'heritage', 'maharashtra', 'Nashik', 'Trimbak', 'Nashik', 'Trimbakeshwar, Nashik District, Maharashtra', 19.9322::double precision, 73.5308::double precision, 'Trimbakeshwar temple approach', 'https://www.maharashtratourism.gov.in/', 'Directorate of Tourism, Government of Maharashtra', 'https://www.maharashtratourism.gov.in/'),
    ('official-bibi-ka-maqbara-mh', 'Bibi Ka Maqbara', '17th-century Mughal funerary monument located in Chhatrapati Sambhajinagar, protected by the Archaeological Survey of India.', 'heritage', 'maharashtra', 'Chhatrapati Sambhajinagar', 'Begumpura', 'Chhatrapati Sambhajinagar', 'Begumpura, Chhatrapati Sambhajinagar, Maharashtra', 19.9013::double precision, 75.3202::double precision, 'ASI monument ticket entrance', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-lonar-crater-mh', 'Lonar Crater & Temples', 'Ancient hyper-velocity basalt impact crater lake accompanied by historic temple ruins in Buldhana district, Vidarbha.', 'nature', 'maharashtra', 'Buldhana', 'Lonar', 'Lonar', 'Lonar, Buldhana District, Maharashtra', 19.9758::double precision, 76.5069::double precision, 'Lonar crater viewpoint access', 'https://asi.nic.in/', 'ASI & Maharashtra Tourism', 'https://www.maharashtratourism.gov.in/'),

    -- ===================== ASSAM (10, GEOGRAPHICALLY DIVERSE) =====================
    ('official-kaziranga-national-park-as', 'Kaziranga National Park', 'UNESCO World Heritage floodplain grassland reserve protecting the Indian one-horned rhinoceros and rich wetland biodiversity.', 'nature', 'assam', 'Golaghat', 'Kohora', 'Kaziranga', 'Kaziranga National Park, Golaghat / Nagaon Districts, Assam', 26.6670::double precision, 93.3500::double precision, 'Kohora central range gate', 'https://assamtourism.gov.in/', 'Assam Tourism (Govt. of Assam)', 'https://assamtourism.gov.in/'),
    ('official-kamakhya-temple-as', 'Kamakhya Temple', 'Historic Shakti Peetha shrine perched atop Nilachal Hill overlooking the Brahmaputra River in Guwahati.', 'heritage', 'assam', 'Kamrup Metropolitan', 'Nilachal Hill', 'Guwahati', 'Kamakhya, Nilachal Hill, Guwahati, Assam', 26.1664::double precision, 91.7055::double precision, 'Kamakhya hill temple road', 'https://assamtourism.gov.in/', 'Assam Tourism (Govt. of Assam)', 'https://assamtourism.gov.in/'),
    ('official-majuli-island-as', 'Majuli River Island', 'One of the world’s largest inhabited river islands in the Brahmaputra, famed for Neo-Vaishnavite Satras and mask craft.', 'community', 'assam', 'Majuli', 'Garamur', 'Majuli', 'Majuli River Island, Assam', 27.0000::double precision, 94.2170::double precision, 'Kamalabari / Nimati ferry landing', 'https://assamtourism.gov.in/', 'Assam Tourism (Govt. of Assam)', 'https://assamtourism.gov.in/'),
    ('official-rang-ghar-as', 'Rang Ghar', 'Two-storeyed Ahom-era royal pavilion in Sivasagar used for observing traditional festivals and sports.', 'heritage', 'assam', 'Sivasagar', 'Joysagar', 'Sivasagar', 'Rang Ghar, Sivasagar, Assam', 26.9670::double precision, 94.6190::double precision, 'ASI monument gate, Sivasagar', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI) — Guwahati Circle', 'https://asi.nic.in/'),
    ('official-kareng-ghar-as', 'Kareng Ghar (Ahom Raja’s Palace)', 'Multi-storeyed historic palace of the Ahom rulers at Garhgaon, maintained as a centrally protected monument.', 'heritage', 'assam', 'Sivasagar', 'Garhgaon', 'Sivasagar', 'Garhgaon, Sivasagar District, Assam', 26.9366::double precision, 94.7452::double precision, 'ASI palace entrance, Garhgaon', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI) — Guwahati Circle', 'https://asi.nic.in/'),
    ('official-manas-national-park-as', 'Manas National Park', 'UNESCO World Heritage wildlife sanctuary and tiger reserve along the Himalayan foothills in western Assam.', 'nature', 'assam', 'Baksa', 'Bansbari', 'Barpeta Road', 'Manas National Park, Baksa / Barpeta Districts, Assam', 26.6500::double precision, 91.0000::double precision, 'Bansbari park entrance gate', 'https://assamtourism.gov.in/', 'Assam Tourism (Govt. of Assam)', 'https://assamtourism.gov.in/'),
    ('official-umananda-island-as', 'Umananda Island', 'Smallest inhabited river island shrine situated midstream in the Brahmaputra River off Guwahati.', 'heritage', 'assam', 'Kamrup Metropolitan', 'Kachari Ghat', 'Guwahati', 'Peacock Island, Brahmaputra River, Guwahati, Assam', 26.1964::double precision, 91.7453::double precision, 'Kachari Ghat ferry point', 'https://assamtourism.gov.in/', 'Assam Tourism (Govt. of Assam)', 'https://assamtourism.gov.in/'),
    ('official-sualkuchi-weaving-as', 'Sualkuchi Weaving Village', 'Renowned handloom cluster on the north bank of the Brahmaputra celebrated for Muga golden silk and traditional Gamosa weaving.', 'craft', 'assam', 'Kamrup', 'Sualkuchi', 'Sualkuchi', 'Sualkuchi, Kamrup District, Assam', 26.1700::double precision, 91.5700::double precision, 'Sualkuchi main weaving bazaar', 'https://assamtourism.gov.in/', 'Assam Tourism (Govt. of Assam)', 'https://assamtourism.gov.in/'),
    ('official-hajo-precinct-as', 'Hajo Pilgrimage Precinct', 'Historic cultural center in Kamrup revered across Hindu, Buddhist, and Islamic traditions.', 'heritage', 'assam', 'Kamrup', 'Hajo', 'Hajo', 'Hajo, Kamrup District, Assam', 26.2452::double precision, 91.5253::double precision, 'Hajo heritage town center', 'https://assamtourism.gov.in/', 'Assam Tourism (Govt. of Assam)', 'https://assamtourism.gov.in/'),
    ('official-haflong-hill-town-as', 'Haflong Hill Town', 'Only major hill station in Assam situated in the Barail mountain range of Dima Hasao district.', 'nature', 'assam', 'Dima Hasao', 'Haflong', 'Haflong', 'Haflong, Dima Hasao District, Assam', 25.1648::double precision, 93.0174::double precision, 'Haflong Lake viewpoint', 'https://assamtourism.gov.in/', 'Assam Tourism (Govt. of Assam)', 'https://assamtourism.gov.in/'),

    -- ===================== UTTAR PRADESH (10, GEOGRAPHICALLY DIVERSE) =====================
    ('official-taj-mahal-up', 'Taj Mahal', 'UNESCO World Heritage white marble mausoleum in Agra protected and ticketed by the Archaeological Survey of India.', 'heritage', 'uttar-pradesh', 'Agra', 'Tajganj', 'Agra', 'Dharmapuri, Forest Colony, Tajganj, Agra, Uttar Pradesh', 27.1750::double precision, 78.0422::double precision, 'East / West Gate ASI entry', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-agra-fort-up', 'Agra Fort', 'UNESCO World Heritage red sandstone Mughal fortress on the banks of the Yamuna River.', 'heritage', 'uttar-pradesh', 'Agra', 'Rakabganj', 'Agra', 'Agra Fort, Rakabganj, Agra, Uttar Pradesh', 27.1795::double precision, 78.0211::double precision, 'Amar Singh Gate ASI entry', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-fatehpur-sikri-up', 'Fatehpur Sikri', '16th-century fortified Mughal capital complex featuring Buland Darwaza and red sandstone palaces.', 'heritage', 'uttar-pradesh', 'Agra', 'Fatehpur Sikri', 'Fatehpur Sikri', 'Fatehpur Sikri, Agra District, Uttar Pradesh', 27.0937::double precision, 77.6600::double precision, 'ASI royal complex entrance', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-sarnath-up', 'Sarnath Excavated Remains & Museum', 'Major Buddhist pilgrimage site near Varanasi where Gautama Buddha delivered his first sermon, featuring ASI museum archives.', 'museum', 'uttar-pradesh', 'Varanasi', 'Sarnath', 'Varanasi', 'Sarnath, Varanasi, Uttar Pradesh', 25.3780::double precision, 83.0251::double precision, 'Sarnath archaeological park gate', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-bara-imambara-up', 'Bara Imambara', '18th-century architectural complex in Lucknow built by Nawab Asaf-ud-Daula, renowned for its central vaulted hall.', 'heritage', 'uttar-pradesh', 'Lucknow', 'Machchhi Bhavan', 'Lucknow', 'Husainabad, Lucknow, Uttar Pradesh', 26.8692::double precision, 80.9128::double precision, 'Bara Imambara main gate', 'https://www.upstdc.co.in/', 'UP State Tourism Development Corporation (UPSTDC)', 'https://www.upstdc.co.in/'),
    ('official-lucknow-residency-up', 'Lucknow Residency Complex', 'Centrally protected historical ruins and museum in Lucknow commemorating the events of 1857.', 'heritage', 'uttar-pradesh', 'Lucknow', 'Kaiserbagh', 'Lucknow', 'Mahatma Gandhi Marg, Lucknow, Uttar Pradesh', 26.8618::double precision, 80.9257::double precision, 'Residency main ASI gate', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-jhansi-fort-up', 'Jhansi Fort', '17th-century hilltop Bundela fortress in Jhansi closely linked with Rani Lakshmibai.', 'heritage', 'uttar-pradesh', 'Jhansi', 'Fort Road', 'Jhansi', 'Jhansi Fort, Jhansi, Uttar Pradesh', 25.4581::double precision, 78.5754::double precision, 'Jhansi Fort main gateway', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-triveni-sangam-up', 'Triveni Sangam', 'Confluence of the Ganga, Yamuna, and mythical Saraswati rivers in Prayagraj, hosting historic seasonal bathing festivals.', 'heritage', 'uttar-pradesh', 'Prayagraj', 'Daraganj', 'Prayagraj', 'Sangam Area, Prayagraj, Uttar Pradesh', 25.4217::double precision, 81.8808::double precision, 'Sangam Nose public ghat', 'https://www.upstdc.co.in/', 'UPSTDC & Incredible India', 'https://www.incredibleindia.gov.in/'),
    ('official-kushinagar-up', 'Kushinagar Mahaparinirvana Precinct', 'Internationally significant Buddhist pilgrimage site associated with the Parinirvana of Gautama Buddha.', 'heritage', 'uttar-pradesh', 'Kushinagar', 'Kushinagar', 'Kushinagar', 'Kushinagar, Uttar Pradesh', 26.7410::double precision, 83.8880::double precision, 'Mahaparinirvana temple campus', 'https://www.incredibleindia.gov.in/', 'Incredible India (Ministry of Tourism)', 'https://www.incredibleindia.gov.in/'),
    ('official-ayodhya-ram-mandir-up', 'Ayodhya Ram Janmabhoomi Mandir', 'Major pilgrimage and architectural temple precinct located in the historic city of Ayodhya along the Sarayu River.', 'heritage', 'uttar-pradesh', 'Ayodhya', 'Ramkot', 'Ayodhya', 'Ayodhya, Uttar Pradesh', 26.7956::double precision, 82.1943::double precision, 'Public pilgrimage corridor entrance', 'https://www.upstdc.co.in/', 'UP State Tourism Development Corporation (UPSTDC)', 'https://www.upstdc.co.in/'),

    -- ===================== RAJASTHAN (10, GEOGRAPHICALLY DIVERSE) =====================
    ('official-amber-fort-rj', 'Amber Fort (Amer Palace)', 'UNESCO World Heritage hill fortress overlooking Maota Lake near Jaipur featuring ornate Rajput-Mughal courtyards.', 'heritage', 'rajasthan', 'Jaipur', 'Amer', 'Jaipur', 'Devisinghpura, Amer, Jaipur, Rajasthan', 26.9859::double precision, 75.8507::double precision, 'Suraj Pol / Jaleb Chowk entrance', 'http://tourism.rajasthan.gov.in/', 'Rajasthan Tourism (Govt. of Rajasthan)', 'http://tourism.rajasthan.gov.in/'),
    ('official-hawa-mahal-rj', 'Hawa Mahal', 'Iconic five-storeyed pink sandstone facade in Jaipur constructed with 953 latticed jharokha windows.', 'heritage', 'rajasthan', 'Jaipur', 'Badi Choupad', 'Jaipur', 'Hawa Mahal Road, Badi Choupad, Jaipur, Rajasthan', 26.9239::double precision, 75.8267::double precision, 'Hawa Mahal rear tourist entrance', 'http://tourism.rajasthan.gov.in/', 'Rajasthan Tourism (Govt. of Rajasthan)', 'http://tourism.rajasthan.gov.in/'),
    ('official-jantar-mantar-jaipur-rj', 'Jantar Mantar, Jaipur', 'UNESCO World Heritage astronomical observatory housing the world’s largest stone sundial and precision instruments.', 'heritage', 'rajasthan', 'Jaipur', 'Tripolia Bazar', 'Jaipur', 'Gangori Bazaar, J.D.A. Market, Jaipur, Rajasthan', 26.9214::double precision, 75.8212::double precision, 'Jantar Mantar public gate', 'http://tourism.rajasthan.gov.in/', 'Rajasthan Tourism & ASI', 'http://tourism.rajasthan.gov.in/'),
    ('official-chittorgarh-fort-rj', 'Chittorgarh Fort', 'UNESCO World Heritage hill fort spanning a towering plateau in Mewar, home to Vijay Stambh and historic palaces.', 'heritage', 'rajasthan', 'Chittorgarh', 'Chittorgarh Fort', 'Chittorgarh', 'Chittorgarh Fort Village, Chittorgarh, Rajasthan', 24.8863::double precision, 74.6470::double precision, 'Ram Pol fortress entrance', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-kumbhalgarh-fort-rj', 'Kumbhalgarh Fort', 'UNESCO World Heritage Aravalli hill fortress famed for its expansive perimeter fortification wall.', 'heritage', 'rajasthan', 'Rajsamand', 'Kumbhalgarh', 'Kumbhalgarh', 'Kumbhalgarh, Rajsamand District, Rajasthan', 25.1489::double precision, 73.5803::double precision, 'Ram Pol main fort entrance', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-ranthambore-fort-rj', 'Ranthambore Fort', 'Historic hilltop fortress situated within the Ranthambore National Park reserve in Sawai Madhopur.', 'heritage', 'rajasthan', 'Sawai Madhopur', 'Ranthambore', 'Sawai Madhopur', 'Ranthambore Fort, Sawai Madhopur, Rajasthan', 26.0203::double precision, 76.4550::double precision, 'Fort approach via Ranthambore gate', 'https://asi.nic.in/', 'ASI & Rajasthan Tourism', 'http://tourism.rajasthan.gov.in/'),
    ('official-jaisalmer-fort-rj', 'Jaisalmer Fort', 'UNESCO World Heritage golden sandstone living fort rising above the Thar Desert on Trikuta Hill.', 'heritage', 'rajasthan', 'Jaisalmer', 'Fort Road', 'Jaisalmer', 'Fort Road, Amar Sagar Pol, Jaisalmer, Rajasthan', 26.9127::double precision, 70.9126::double precision, 'Akhai Pol fort gateway', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),
    ('official-mehrangarh-fort-rj', 'Mehrangarh Fort', 'Towering sandstone citadel overlooking Jodhpur with historic palace courtyards and museum galleries.', 'heritage', 'rajasthan', 'Jodhpur', 'Sodagaran Mohalla', 'Jodhpur', 'The Fort, Paota, Jodhpur, Rajasthan', 26.2981::double precision, 73.0189::double precision, 'Jai Pol main fort gate', 'http://tourism.rajasthan.gov.in/', 'Rajasthan Tourism & Incredible India', 'https://www.incredibleindia.gov.in/'),
    ('official-city-palace-udaipur-rj', 'City Palace, Udaipur', 'Lakeside palace complex along Lake Pichola representing Mewar architectural heritage.', 'heritage', 'rajasthan', 'Udaipur', 'Old City', 'Udaipur', 'Old City, Udaipur, Rajasthan', 24.5760::double precision, 73.6830::double precision, 'Badi Pol entrance courtyard', 'http://tourism.rajasthan.gov.in/', 'Rajasthan Tourism (Govt. of Rajasthan)', 'http://tourism.rajasthan.gov.in/'),
    ('official-keoladeo-bharatpur-rj', 'Keoladeo National Park', 'UNESCO World Heritage wetland bird sanctuary in Bharatpur hosting migratory waterfowl species.', 'nature', 'rajasthan', 'Bharatpur', 'Bharatpur', 'Bharatpur', 'Keoladeo National Park, Bharatpur, Rajasthan', 27.1667::double precision, 77.5167::double precision, 'Keoladeo main entry gate', 'http://tourism.rajasthan.gov.in/', 'Rajasthan Tourism & Incredible India', 'https://www.incredibleindia.gov.in/'),

    -- ===================== HIMACHAL PRADESH (10, GEOGRAPHICALLY DIVERSE) =====================
    ('official-kangra-fort-hp', 'Kangra Fort', 'Ancient Himalayan hilltop fortress above the confluence of the Banganga and Manjhi rivers in Kangra Valley.', 'heritage', 'himachal-pradesh', 'Kangra', 'Old Kangra', 'Kangra', 'Old Kangra, Kangra District, Himachal Pradesh', 32.0873::double precision, 76.2552::double precision, 'Ranjit Singh Gate ASI entry', 'https://hpkangra.nic.in/tourist-place/kangra-fort/', 'District Kangra Official NIC Portal & ASI (Shimla Circle)', 'https://hpkangra.nic.in/tourist-place/kangra-fort/'),
    ('official-masroor-temples-hp', 'Masroor Rock-Cut Temples', '8th-century monolithic Nagara-style rock-cut temple complex in Kangra Valley.', 'heritage', 'himachal-pradesh', 'Kangra', 'Masroor', 'Nagrota Surian', 'Masroor, Kangra District, Himachal Pradesh', 32.0726::double precision, 76.1371::double precision, 'ASI monument gate, Masroor', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI) — Shimla Circle', 'https://asi.nic.in/'),
    ('official-ridge-shimla-hp', 'The Ridge, Shimla', 'Open heritage promenade at the center of Shimla linking Mall Road and historic hill landmarks.', 'walk', 'himachal-pradesh', 'Shimla', 'The Ridge', 'Shimla', 'The Ridge, Mall Road, Shimla, Himachal Pradesh', 31.1075::double precision, 77.1734::double precision, 'Christ Church / Mall Road promenade', 'https://hptdc.in/', 'Himachal Pradesh Tourism (HPTDC)', 'https://hptdc.in/'),
    ('official-hadimba-temple-hp', 'Hadimba Devi Temple', 'Distinctive four-tiered wooden pagoda-style shrine surrounded by cedar deodar forests in Manali.', 'heritage', 'himachal-pradesh', 'Kullu', 'Dhungri', 'Manali', 'Dhungri, Manali, Kullu District, Himachal Pradesh', 32.2423::double precision, 77.1874::double precision, 'Dhungri forest temple path', 'https://hptdc.in/', 'Himachal Pradesh Tourism (HPTDC)', 'https://hptdc.in/'),
    ('official-ghnp-hp', 'Great Himalayan National Park', 'UNESCO World Heritage alpine conservation reserve spanning temperate forests and high-altitude glaciers in Kullu.', 'nature', 'himachal-pradesh', 'Kullu', 'Sai Ropa', 'Banjar', 'Great Himalayan National Park, Kullu District, Himachal Pradesh', 31.7330::double precision, 77.5500::double precision, 'Sai Ropa interpretation center', 'https://www.greathimalayannationalpark.org/', 'Great Himalayan National Park Official Portal', 'https://www.greathimalayannationalpark.org/'),
    ('official-key-monastery-hp', 'Key Monastery (Kye Gompa)', 'Iconic hilltop Tibetan Buddhist monastery perched above the Spiti River valley in Lahaul and Spiti.', 'heritage', 'himachal-pradesh', 'Lahaul and Spiti', 'Kaza', 'Spiti', 'Key Village, Spiti Valley, Himachal Pradesh', 32.2978::double precision, 78.0119::double precision, 'Key village road approach', 'https://hptdc.in/', 'Himachal Pradesh Tourism (HPTDC)', 'https://hptdc.in/'),
    ('official-rohtang-pass-hp', 'Rohtang Pass', 'High mountain pass on the eastern Pir Panjal range connecting Kullu Valley with Lahaul and Spiti (seasonal access).', 'nature', 'himachal-pradesh', 'Kullu', 'Rohtang', 'Manali', 'Rohtang Pass, Leh-Manali Highway, Himachal Pradesh', 32.3728::double precision, 77.2465::double precision, 'Pass viewpoint (seasonal permits apply)', 'https://hptdc.in/', 'Himachal Pradesh Tourism (HPTDC)', 'https://hptdc.in/'),
    ('official-chaurasi-bharmour-hp', 'Chaurasi Temple Complex', 'Ancient cluster of stone shrines in the Himalayan town of Bharmour in Chamba district.', 'heritage', 'himachal-pradesh', 'Chamba', 'Bharmour', 'Bharmour', 'Bharmour, Chamba District, Himachal Pradesh', 32.4430::double precision, 76.5370::double precision, 'Chaurasi courtyard entrance', 'https://asi.nic.in/', 'ASI & Himachal Pradesh Tourism', 'https://asi.nic.in/'),
    ('official-khajjiar-hp', 'Khajjiar Plateau', 'High-altitude cedar-ringed meadow and lake plateau located near Dalhousie in Chamba district.', 'nature', 'himachal-pradesh', 'Chamba', 'Khajjiar', 'Dalhousie', 'Khajjiar, Chamba District, Himachal Pradesh', 32.5462::double precision, 76.0581::double precision, 'Khajjiar meadow walkway', 'https://hptdc.in/', 'Himachal Pradesh Tourism (HPTDC)', 'https://hptdc.in/'),
    ('official-baijnath-temple-hp', 'Baijnath Temple', '13th-century stone temple dedicated to Shiva in Kangra district, preserved for its classic Himalayan shikhara craft.', 'heritage', 'himachal-pradesh', 'Kangra', 'Baijnath', 'Baijnath', 'Baijnath, Kangra District, Himachal Pradesh', 32.0836::double precision, 76.9664::double precision, 'Temple courtyard main gate', 'https://asi.nic.in/', 'Archaeological Survey of India (ASI)', 'https://asi.nic.in/'),

    -- ===================== KERALA (10, GEOGRAPHICALLY DIVERSE) =====================
    ('official-fort-st-angelo-kl', 'Fort St. Angelo (Kannur Fort)', '16th-century coastal laterite fortress overlooking the Arabian Sea in Kannur, protected by ASI Thrissur Circle.', 'heritage', 'kerala', 'Kannur', 'Kannur Cantonment', 'Kannur', 'Fort Road, Kannur Cantonment, Kerala', 11.8541::double precision, 75.3719::double precision, 'ASI fort entrance gate', 'https://www.keralatourism.org/destination/st-angelo-fort-kannur/83/', 'Kerala Tourism & ASI (Thrissur Circle)', 'https://www.keralatourism.org/destination/st-angelo-fort-kannur/83/'),
    ('official-fort-kochi-kl', 'Fort Kochi Heritage Precinct', 'Historic maritime quarter in Ernakulam known for colonial-era architecture, Chinese fishing nets, and coastal lanes.', 'walk', 'kerala', 'Ernakulam', 'Fort Kochi', 'Kochi', 'Fort Kochi, Ernakulam District, Kerala', 9.9658::double precision, 76.2421::double precision, 'Fort Kochi ferry / Vasco da Gama Square', 'https://www.keralatourism.org/destination/fort-kochi/422/', 'Kerala Tourism (Govt. of Kerala)', 'https://www.keralatourism.org/destination/fort-kochi/422/'),
    ('official-periyar-national-park-kl', 'Periyar National Park', 'Protected Western Ghats wildlife sanctuary and tiger reserve surrounding Periyar Lake in Thekkady.', 'nature', 'kerala', 'Idukki', 'Thekkady', 'Kumily', 'Thekkady, Kumily, Idukki District, Kerala', 9.5775::double precision, 77.1800::double precision, 'Thekkady forest checkpost', 'https://www.keralatourism.org/destination/periyar-tiger-reserve-thekkady/192/', 'Kerala Tourism (Govt. of Kerala)', 'https://www.keralatourism.org/destination/periyar-tiger-reserve-thekkady/192/'),
    ('official-alleppey-backwaters-kl', 'Alleppey (Alappuzha) Backwaters', 'Iconic network of lagoons, canals, and lakes linking coastal Alappuzha with Kuttanad.', 'nature', 'kerala', 'Alappuzha', 'Alappuzha', 'Alappuzha', 'Alappuzha Finishing Point, Kerala', 9.4981::double precision, 76.3388::double precision, 'Alappuzha DTPC boat jetty', 'https://www.keralatourism.org/destination/alappuzha-backwaters/17/', 'Kerala Tourism (Govt. of Kerala)', 'https://www.keralatourism.org/destination/alappuzha-backwaters/17/'),
    ('official-bekal-fort-kl', 'Bekal Fort', 'Largest coastal fort in Kerala standing on a headland above the Arabian Sea in Kasaragod district.', 'heritage', 'kerala', 'Kasaragod', 'Bekal', 'Bekal', 'Bekal Fort, Kasaragod District, Kerala', 12.3965::double precision, 75.0351::double precision, 'Bekal Fort main gate', 'https://www.keralatourism.org/destination/bekal-fort/303/', 'Kerala Tourism (Govt. of Kerala)', 'https://www.keralatourism.org/destination/bekal-fort/303/'),
    ('official-athirappilly-falls-kl', 'Athirappilly Falls', 'Prominent cascade along the Chalakudy River framed by Western Ghats rainforest in Thrissur district.', 'nature', 'kerala', 'Thrissur', 'Athirappilly', 'Chalakudy', 'Athirappilly, Thrissur District, Kerala', 10.2847::double precision, 76.5686::double precision, 'Forest counter viewpoint entrance', 'https://www.keralatourism.org/destination/athirappilly-waterfalls/193/', 'Kerala Tourism (Govt. of Kerala)', 'https://www.keralatourism.org/destination/athirappilly-waterfalls/193/'),
    ('official-padmanabhaswamy-temple-kl', 'Sree Padmanabhaswamy Temple', 'Historic Dravidian-Kerala style temple located at East Fort in Thiruvananthapuram.', 'heritage', 'kerala', 'Thiruvananthapuram', 'East Fort', 'Thiruvananthapuram', 'West Nada, East Fort, Thiruvananthapuram, Kerala', 8.4828::double precision, 76.9436::double precision, 'East Fort / Nada public entrance', 'https://www.keralatourism.org/destination/sree-padmanabhaswamy-temple-thiruvananthapuram/114/', 'Kerala Tourism (Govt. of Kerala)', 'https://www.keralatourism.org/destination/sree-padmanabhaswamy-temple-thiruvananthapuram/114/'),
    ('official-munnar-hills-kl', 'Munnar Hill Station', 'Highland Western Ghats tea-growing region famed for misty valleys, shola forests, and mountain viewpoints.', 'nature', 'kerala', 'Idukki', 'Munnar', 'Munnar', 'Munnar, Idukki District, Kerala', 10.0159::double precision, 77.0480::double precision, 'Munnar DTPC information center', 'https://www.keralatourism.org/destination/munnar/202/', 'Kerala Tourism (Govt. of Kerala)', 'https://www.keralatourism.org/destination/munnar/202/'),
    ('official-edakkal-caves-kl', 'Edakkal Caves', 'Prehistoric rock shelter perched on Ambukuthi Mala in Wayanad featuring ancient Neolithic petroglyphs.', 'heritage', 'kerala', 'Wayanad', 'Nenmeni', 'Sulthan Bathery', 'Edakkal, Ambukuthi Mala, Wayanad District, Kerala', 11.6268::double precision, 76.2342::double precision, 'Edakkal base trail counter', 'https://www.keralatourism.org/destination/edakkal-caves-wayanad/390/', 'Kerala Tourism (Govt. of Kerala)', 'https://www.keralatourism.org/destination/edakkal-caves-wayanad/390/'),
    ('official-kovalam-beach-kl', 'Kovalam Beach', 'Crescent-shaped Arabian Sea coastline south of Thiruvananthapuram anchored by Lighthouse Beach.', 'nature', 'kerala', 'Thiruvananthapuram', 'Kovalam', 'Thiruvananthapuram', 'Kovalam, Thiruvananthapuram District, Kerala', 8.4004::double precision, 76.9787::double precision, 'Lighthouse Beach promenade', 'https://www.keralatourism.org/destination/kovalam-beach/236/', 'Kerala Tourism (Govt. of Kerala)', 'https://www.keralatourism.org/destination/kovalam-beach/236/')
) as v(
  slug,
  title,
  description,
  category_slug,
  state,
  district,
  area,
  city,
  address,
  lat,
  lng,
  public_meeting,
  official_website,
  source_name,
  source_url
)
on conflict (slug) do update
  set title = excluded.title,
      description = excluded.description,
      host_id = excluded.host_id,
      category_id = excluded.category_id,
      state = excluded.state,
      district = excluded.district,
      area = excluded.area,
      city = excluded.city,
      address = excluded.address,
      sensitive = false,
      public_latitude = excluded.public_latitude,
      public_longitude = excluded.public_longitude,
      area_centroid_latitude = excluded.area_centroid_latitude,
      area_centroid_longitude = excluded.area_centroid_longitude,
      cost_inr = null,
      cost_includes = excluded.cost_includes,
      duration_min = null,
      status = 'approved',
      public_meeting = excluded.public_meeting,
      official_website = excluded.official_website,
      opening_hours = null,
      source_name = excluded.source_name,
      source_url = excluded.source_url,
      source_type = 'government',
      verified_at = excluded.verified_at,
      data_status = 'verified',
      is_synthetic = false,
      is_demo = false,
      is_published = true
  where localpicks_experiences.is_synthetic = false
    and localpicks_experiences.is_demo = false;

-- Zero synthetic reviews, ratings, crowd observations, or saved rows added.
