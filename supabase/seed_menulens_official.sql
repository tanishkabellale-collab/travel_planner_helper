-- ============================================================================
-- Official Seed Script: Menu Lens (FSSAI & Six-State Cuisine Portals)
-- ============================================================================
-- Prerequisites:
--   1. Migration 006 (202612250006_menulens_schema_and_rls.sql)
--   2. Migration 013 (202612270006_menulens_official_multistate.sql)
--
-- Data Integrity Rules:
--   - All 9 URLs verified via live HTTP GET 200 + content match on 2026-12-27.
--   - Zero fabricated restaurant menus, prices, ingredients, allergens, or
--     nutritional values (all four boolean flags enforced false).
--   - Clearly separates traditional regional cuisine references from actual
--     restaurant-verified ingredient/allergen disclosures.
--   - Existing Demo Menus A / B / C in public.menulens_menus remain untouched.
-- ============================================================================

insert into public.menulens_official_sources (
  slug,
  name,
  directory_kind,
  states_covered,
  source_url,
  source_type,
  source_specificity,
  cuisine_notes,
  traditional_dishes,
  is_restaurant_menu,
  menu_prices_available,
  allergen_certification_available,
  nutrition_data_available,
  verified_at,
  data_status,
  is_published
)
values
  (
    'fssai-official',
    'FSSAI (Food Safety and Standards Authority of India)',
    'food_safety_regulator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://fssai.gov.in/',
    'government',
    'root_portal',
    'National food-safety regulator publishing allergen labelling regulations for packaged foods and food-safety standards. Does not publish live restaurant menus.',
    array[]::text[],
    false,
    false,
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'eat-right-india-official',
    'Eat Right India (FSSAI Initiative)',
    'food_safety_regulator',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://eatrightindia.gov.in/',
    'government',
    'root_portal',
    'National safe and healthy eating initiative under FSSAI providing consumer food-hygiene guidance. Not a verified allergen directory for individual restaurants.',
    array[]::text[],
    false,
    false,
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'incredible-india-official',
    'Incredible India (Ministry of Tourism)',
    'national_tourism_portal',
    array['maharashtra', 'assam', 'uttar-pradesh', 'rajasthan', 'himachal-pradesh', 'kerala'],
    'https://www.incredibleindia.gov.in/en',
    'government',
    'root_portal',
    'Official national tourism portal covering regional heritage and culinary traditions across India. Root portal only; not a restaurant menu or ingredient database.',
    array[]::text[],
    false,
    false,
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'maharashtra-tourism-cuisine',
    'Maharashtra Tourism (Official State Portal)',
    'state_cuisine_portal',
    array['maharashtra'],
    'https://maharashtratourism.gov.in/',
    'state-tourism',
    'root_portal',
    'Official state tourism portal. Traditional cuisine names below are cultural reference only — actual restaurant recipes, ingredients, allergens, and prices are unverified.',
    array['Puran Poli', 'Misal Pav', 'Vada Pav', 'Modak', 'Pithla Bhakri', 'Sol Kadhi'],
    false,
    false,
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'assam-tourism-cuisine',
    'Assam Tourism (Official State Portal)',
    'state_cuisine_portal',
    array['assam'],
    'https://assamtourism.gov.in/',
    'state-tourism',
    'root_portal',
    'Official state tourism portal. Traditional cuisine names below are cultural reference only — actual restaurant recipes, ingredients, allergens, and prices are unverified.',
    array['Masor Tenga', 'Khar', 'Pitha', 'Aloo Pitika', 'Duck Curry (Haahor Mangsho)', 'Assam Tea'],
    false,
    false,
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'upstdc-cuisine',
    'UPSTDC — Uttar Pradesh Tourism',
    'state_cuisine_portal',
    array['uttar-pradesh'],
    'https://www.upstdc.co.in/',
    'state-tourism',
    'root_portal',
    'Official Uttar Pradesh tourism portal. Traditional cuisine names below are cultural reference only — actual restaurant recipes, ingredients, allergens, and prices are unverified.',
    array['Awadhi Biryani', 'Galouti Kebab', 'Peda (Mathura)', 'Bedai & Jalebi', 'Tehri', 'Petha (Agra)'],
    false,
    false,
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'rajasthan-tourism-cuisine',
    'Rajasthan Tourism (Official State Portal)',
    'state_cuisine_portal',
    array['rajasthan'],
    'https://www.tourism.rajasthan.gov.in/',
    'state-tourism',
    'root_portal',
    'Official state tourism portal. Traditional cuisine names below are cultural reference only — actual restaurant recipes, ingredients, allergens, and prices are unverified.',
    array['Dal Baati Churma', 'Ker Sangri', 'Gatte ki Sabzi', 'Ghewar', 'Laal Maas', 'Pyaaz Kachori'],
    false,
    false,
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'hptdc-cuisine',
    'HPTDC — Himachal Pradesh Tourism',
    'state_cuisine_portal',
    array['himachal-pradesh'],
    'https://hptdc.hp.gov.in/',
    'state-tourism',
    'root_portal',
    'Official Himachal Pradesh tourism portal. Traditional cuisine names below are cultural reference only — actual restaurant recipes, ingredients, allergens, and prices are unverified.',
    array['Dham', 'Siddu', 'Chana Madra', 'Babru', 'Tudkiya Bhath', 'Mittha'],
    false,
    false,
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  ),
  (
    'kerala-tourism-food',
    'Kerala Tourism — Kerala Food & Cuisine',
    'state_cuisine_portal',
    array['kerala'],
    'https://www.keralatourism.org/kerala-food/',
    'state-tourism',
    'cuisine_page',
    'Official cuisine-specific state tourism page. Traditional dishes listed for cultural context only — verify exact ingredients, allergens, cross-contact, and prices with restaurant staff.',
    array['Sadya', 'Appam & Stew', 'Puttu & Kadala Curry', 'Karimeen Pollichathu', 'Avial', 'Palada Payasam'],
    false,
    false,
    false,
    false,
    '2026-12-27T00:00:00Z',
    'verified',
    true
  )
on conflict (slug) do update
  set name = excluded.name,
      directory_kind = excluded.directory_kind,
      states_covered = excluded.states_covered,
      source_url = excluded.source_url,
      source_type = excluded.source_type,
      source_specificity = excluded.source_specificity,
      cuisine_notes = excluded.cuisine_notes,
      traditional_dishes = excluded.traditional_dishes,
      is_restaurant_menu = false,
      menu_prices_available = false,
      allergen_certification_available = false,
      nutrition_data_available = false,
      verified_at = excluded.verified_at,
      data_status = excluded.data_status,
      is_published = true;

-- Zero fabricated restaurant menus, prices, ingredients, allergens, or nutrition facts inserted.
