# SAFAR GO — Official Six-State Data Integration

This document tracks verified government and official institutional datasets integrated into Safar Go across **Maharashtra, Assam, Uttar Pradesh, Rajasthan, Himachal Pradesh, and Kerala**.

## Implementation Status

| Feature                             | Status                                      | Migrations    | Official Seed                                      | Verified Records                         |
| :---------------------------------- | :------------------------------------------ | :------------ | :------------------------------------------------- | :--------------------------------------- |
| 1. Local Experiences (`LocalPicks`) | **Ready for manual Supabase SQL execution** | `008` + `009` | `supabase/seed_localpicks_six_states_official.sql` | **60** (10 per state)                    |
| 2. Verified Care Finder             | **Ready for manual Supabase SQL execution** | `010`         | `supabase/seed_verified_care_official.sql`         | **47** verified (+ 13 unverified)        |
| 3. PowerMap                         | **Ready for manual Supabase SQL execution** | `011`         | `supabase/seed_powermap_official.sql`              | **8** verified networks (+ 1 unverified) |
| 4. Connectivity Finder              | **Ready for manual Supabase SQL execution** | `012`         | `supabase/seed_connectivity_official.sql`          | **6** verified portals (+ 2 unverified)  |
| 5. Menu Lens                        | **Ready for manual Supabase SQL execution** | `013`         | `supabase/seed_menulens_official.sql`              | **9** verified portals (4 per state)     |

---

## Feature 1: Local Experiences (`LocalPicks`) — 6 States, 60 Records

### Record Counts & Geographic Coverage

| State                | Count | Regions Covered                                                                                                                                                                                   |
| :------------------- | :---: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Maharashtra**      |  10   | Marathwada (Ajanta, Ellora, Bibi Ka Maqbara), Mumbai & Konkan (Elephanta, Tarkarli), Western MH (Shaniwar Wada, Aga Khan Palace, Panhala Fort), North MH (Trimbakeshwar), Vidarbha (Lonar Crater) |
| **Assam**            |  10   | Central (Kaziranga), Lower Assam (Kamakhya, Umananda, Sualkuchi, Hajo, Manas), Upper Assam (Majuli, Rang Ghar, Kareng Ghar), Hill Region (Haflong)                                                |
| **Uttar Pradesh**    |  10   | Agra/Braj (Taj Mahal, Agra Fort, Fatehpur Sikri), Purvanchal (Sarnath, Kushinagar), Awadh (Bara Imambara, Lucknow Residency, Ayodhya), Bundelkhand (Jhansi Fort), Prayagraj (Triveni Sangam)      |
| **Rajasthan**        |  10   | Dhundhar (Amber Fort, Hawa Mahal, Jantar Mantar), Mewar (Chittorgarh, Kumbhalgarh, City Palace Udaipur), Hadoti/Eastern (Ranthambore, Keoladeo), Marwar (Jaisalmer Fort, Mehrangarh Fort)         |
| **Himachal Pradesh** |  10   | Kangra (Kangra Fort, Masroor, Baijnath), Shimla (The Ridge), Kullu/Manali (Hadimba, GHNP, Rohtang Pass), Spiti (Key Monastery), Chamba (Chaurasi, Khajjiar)                                       |
| **Kerala**           |  10   | North Malabar (Fort St. Angelo, Bekal Fort), Wayanad (Edakkal Caves), Central (Fort Kochi, Athirappilly), Highlands (Periyar, Munnar), Backwaters (Alleppey), South (Padmanabhaswamy, Kovalam)    |

### Official Source Portals Used

- **National:** Archaeological Survey of India (`https://asi.nic.in/`), Incredible India (`https://www.incredibleindia.gov.in/`)
- **Maharashtra:** Maharashtra Tourism (`https://www.maharashtratourism.gov.in/`), District Pune (`https://pune.gov.in/`)
- **Assam:** Assam Tourism (`https://assamtourism.gov.in/`)
- **Uttar Pradesh:** UPSTDC (`https://www.upstdc.co.in/`)
- **Rajasthan:** Rajasthan Tourism (`http://tourism.rajasthan.gov.in/`)
- **Himachal Pradesh:** HPTDC (`https://hptdc.in/`)
- **Kerala:** Kerala Tourism (`https://www.keralatourism.org/`)

### Official Attraction Sources vs. Coordinate Sources

- **Official Attraction Sources (identity, state/district context, and links):**
  - **12 / 60 HTTP-200 verified attraction-level URLs:** All 10 Kerala records (`keralatourism.org/destination/...`), Kangra Fort (`hpkangra.nic.in/tourist-place/kangra-fort/`), and Great Himalayan National Park (`greathimalayannationalpark.org/`).
  - **48 / 60 verified official portal URLs:** Retained on root government/tourism portals (`asi.nic.in`, `incredibleindia.gov.in`, `maharashtratourism.gov.in`, `pune.gov.in`, `assamtourism.gov.in`, `upstdc.co.in`, `tourism.rajasthan.gov.in`, `hptdc.in`). `whc.unesco.org` and `tourism.rajasthan.gov.in` returned HTTP `403` to automated `HEAD` probes; several NIC subpaths returned `404`/timeout. No unverified deep links were invented.
- **Coordinate Reference Sources (separate from official attraction verification):**
  - All 60 latitude/longitude pairs are **reference coordinates** gathered via web lookup (Wikipedia / GeoNames / Wikidata monument entries) solely to satisfy the existing `NOT NULL` coordinate constraints on `public.localpicks_experiences`. They are **not** certified official GIS survey coordinates from government monument portals.
- **Unverified / Unavailable Fields (`NULL`):**
  - `cost_inr`, `duration_min`, `opening_hours`, `image_url`, and live crowd/review data are explicitly `NULL` (zero fabricated entries). Do not present unverified fees, timings, or coordinates as officially certified.

### Data Quality, Duplicates & Demo-Data Compatibility

- **Zero duplicates:** All 60 slugs are unique and upserted via `ON CONFLICT (slug) DO UPDATE`. Reuses `official-shaniwar-wada-pune` and `official-aga-khan-palace-pune` slugs from the earlier 12-row Pune/PCMC seed (`supabase/seed_localpicks_official.sql`).
- **Demo separation preserved:** Existing 40 synthetic Pune/PCMC rows remain untouched with `data_status = 'demo'` and `is_demo = true`. API defaults to `?dataset=official` and never silently falls back to demo records.
- **No fabricated data:** `cost_inr`, `duration_min`, and `opening_hours` are explicitly `NULL` across all 60 records. Zero fake hosts, reviews, ratings, or crowd observations are inserted.
- **System host steward:** One clearly marked system record (`official-maharashtra-public-directory`) satisfies the existing `NOT NULL host_id` foreign key.
- **Optional supplementary Pune/PCMC seed:** `supabase/seed_localpicks_official.sql` contains 10 additional Pune/PCMC gardens & museums (verified `2026-12-27`, including PCMC Science Park hours `10:00 AM – 6:00 PM`, closed Mondays).

---

## Exact SQL Execution Order (Supabase SQL Editor)

1. `supabase/migrations/202612250007_localpicks_schema_rls_and_postgis.sql` _(Migration 007 — base schema & RLS)_
2. `supabase/seed_localpicks.sql` _(Prerequisite: seeds core category slugs & syncs identity sequences; preserves demo rows)_
3. `supabase/migrations/202612270001_localpicks_official_provenance.sql` _(Migration 008 — provenance columns & nullable fees/durations)_
4. `supabase/migrations/202612270002_localpicks_multistate_support.sql` _(Migration 009 — explicit nullable `state` column & composite index)_
5. `supabase/seed_localpicks_six_states_official.sql` _(60 official records across 6 states; `WHERE is_synthetic = false AND is_demo = false` guards protect demo rows)_

_(Optional: run `supabase/seed_localpicks_official.sql` after step 5 only if you want the 10 extra Pune/PCMC gardens & museums.)_

---

## Feature 2: Verified Care Finder — 6 States, 60 Government Hospitals

- **Record counts:** **60** official public hospitals & medical colleges (`10` each: `maharashtra`, `assam`, `uttar-pradesh`, `rajasthan`, `himachal-pradesh`, `kerala`), using IDs `1001..1060` so existing synthetic demo clinics (`1..N`) remain untouched.
- **HTTP + content verification status (`2026-12-27` targeted pass):**
  - **`47` marked `data_status = 'verified'`:** Confirmed HTTP `200` with institutional evidence (including final targeted promotions: `1005` BJGMC/Sassoon via `pune.gov.in`, `1019` LMCH Lakhimpur via `lmchassam.org`, `1031` AIIMS Jodhpur via `aiimsjodhpur.edu.in`, `1043` RPGMC Tanda via `rpgmc.ac.in`, `1053` GMC Kozhikode via `dme.kerala.gov.in`).
  - **`13` kept `data_status = 'unverified'`:** Either returned `HTTP 000`/`301` or returned JS-shell `HTTP 200` without confirming the facility name in HTML (`1016`–`1018` Assam, `1032`–`1036` & `1038`–`1040` Rajasthan, `1057` & `1059` Kerala). Excluded from `GET /api/verified-care/official` until manually verified in a browser.
- **Rajasthan campus deduplication (completed):** Replaced attached-campus duplicates keeping IDs stable: `1038` → **RBM Hospital & GMC Bharatpur**; `1039` → **Shri Kalyan Govt. Medical College & Hospital, Sikar**. All 60 rows now represent distinct campuses.
- **Official institutional sources vs. coordinate reference sources:**
  - _Official portals:_ AIIMS, state GMCs, municipal hospitals (KEM, Nair, YCMH), and district portals (`nashik.gov.in`, `dhs.kerala.gov.in`, `hpkullu.nic.in`, `hpkangra.nic.in`).
  - _Reference coordinates:_ Latitude/longitude pairs are gathered via web lookup (Wikipedia / GeoNames / Mapcarta) solely to satisfy `NOT NULL` schema constraints — **not** certified government GIS survey coordinates.
- **Zero fabricated medical data:** `contact_phone` and `emergency_available` are explicitly `NULL`. Zero rows are inserted into `care_doctors`, `care_fees`, `care_availability`, `care_verifications`, or `care_reviews`.
- **SQL execution order (Supabase SQL Editor):**
  1. `supabase/migrations/202612250005_verified_care_schema_and_rls.sql` _(Migration 005 — base schema)_
  2. `supabase/migrations/202612270003_verified_care_official_multistate.sql` _(Migration 010 — drops `check (is_synthetic)` on `care_facilities`, adds `state`, `district`, provenance columns, backfills demo rows safely)_
  3. `supabase/seed_verified_care_official.sql` _(60 official hospitals with `WHERE is_synthetic = false AND is_demo = false` overwrite guard)_

---

## Feature 3: PowerMap — Official EV Government Portals & CPO Networks

- **Individual EV stations:** **0** fabricated stations inserted into `public.powermap_locations`. Existing 20 synthetic Pune phone/laptop charging outlets remain intact under `power_kind = 'device_outlet'`, `state = 'maharashtra'`, `data_status = 'demo'`.
- **Verified official EV directories (`public.powermap_official_ev_networks`, HTTP `200` + content check `2026-12-27`):**
  - **`8` `verified`:** BEE (`beeindia.gov.in`), MSEDCL EVCS (`evincentive.mahadiscom.in/EVCS/`), APDCL (`apdcl.org`), Tata Power EZ Charge (`tatapower.com/ezcharge`), Statiq (`statiq.in`), Jio-bp pulse (`jiobp.com`), GLIDA (`glida.in`), chargeMOD (`chargemod.com`).
  - **`1` `unverified`:** EV Yatra (`evyatra.beeindia.gov.in/` — returned `HTTP 000` on automated `GET`, excluded from `GET /api/powermap/official`).
- **Gaps:** No free public API exposes verified individual EV station coordinates, connectors, tariffs, or live charger availability. Every record declares `live_status_available = false` (`"Live status unavailable."`).
- **SQL execution order (Supabase SQL Editor):**
  1. `supabase/migrations/202612250004_powermap_schema_rls_and_postgis.sql` _(Migration 004 — base schema)_
  2. `supabase/migrations/202612270004_powermap_official_ev_multistate.sql` _(Migration 011 — adds `state`, `power_kind`, EV columns, and `powermap_official_ev_networks` with read-only RLS)_
  3. `supabase/seed_powermap_official.sql` _(8 verified + 1 unverified EV networks, zero fake stations)_

---

## Feature 4: Connectivity Finder — Official Telecom, PM-WANI & Regulator Directories

- **Street-level Wi-Fi hotspots & sample plans:** **0** fabricated hotspots or recharge plans inserted into `public.connectivity_locations` or `public.connectivity_plans`. Existing simulated Pune Wi-Fi hotspots and demo plans remain intact under Demo Mode.
- **Verified official directories (`public.connectivity_official_sources`, HTTP `200` + content check `2026-12-27`):**
  - **`6` `verified` (covering all 6 states: `maharashtra`, `assam`, `uttar-pradesh`, `rajasthan`, `himachal-pradesh`, `kerala`):**
    - `trai-official` — TRAI (`https://www.trai.gov.in/`)
    - `pmwani-official` — PM-WANI Public Wi-Fi Registry (`https://pmwani.gov.in/`)
    - `airtel-esim-official` — Airtel Official eSIM (`https://www.airtel.in/esim`)
    - `jio-esim-official` — Jio Official eSIM (`https://www.jio.com/jcms/esim`)
    - `bsnl-official` — BSNL Official Portal (`https://www.bsnl.co.in/`)
    - `bsnl-portal-official` — BSNL Self-Care & Recharge Portal (`https://portal.bsnl.in/`)
  - **`2` `unverified` (excluded from `GET /api/connectivity/official`):**
    - `dot-official` — Department of Telecommunications (`https://dot.gov.in/` — returned `HTTP 200` without matching text in initial HTML; pending manual browser check)
    - `vi-esim-official` — Vi Prepaid eSIM (`https://www.myvi.in/prepaid/esim-connection` — returned `HTTP 000` on automated `GET`; pending manual browser check)
- **Gaps & honesty flags:** No free public API provides real-time signal strength, street-level coverage maps, live PM-WANI hotspot uptime, or machine-readable telecom circle tariffs. Every record enforces `live_coverage_available = false` and `pricing_available = false`.
- **SQL execution order (Supabase SQL Editor):**
  1. `supabase/migrations/202612250001_connectivity_schema_and_rls.sql` _(Migration 001 — base schema)_
  2. `supabase/migrations/202612250002_connectivity_postgis_nearby.sql` _(Migration 002 — nearby query)_
  3. `supabase/migrations/202612250003_connectivity_postgis_hardening.sql` _(Migration 003 — hardening)_
  4. `supabase/migrations/202612270005_connectivity_official_multistate.sql` _(Migration 012 — creates read-only `public.connectivity_official_sources`)_
  5. `supabase/seed_connectivity_official.sql` _(6 verified + 2 unverified portals, zero fake hotspots or tariffs)_

---

## Feature 5: Menu Lens — Official Cuisine & Food-Safety Directories

- **Verified restaurant menus, prices, ingredients, allergens & nutrition:** **0** fabricated entries. Existing Demo Menus A / B / C, deterministic allergen rules, OCR upload, staff-question cards, and IndexedDB cache remain untouched.
- **Verified official directories (`public.menulens_official_sources`, HTTP `200` + content check `2026-12-27`):**
  - **`9` `verified` portals (`3` national + `1` state portal per state = `4` per state):**
    - `fssai-official` — FSSAI (`https://fssai.gov.in/`, national regulator)
    - `eat-right-india-official` — Eat Right India (`https://eatrightindia.gov.in/`, FSSAI initiative)
    - `incredible-india-official` — Incredible India (`https://www.incredibleindia.gov.in/en`, national tourism)
    - `maharashtra-tourism-cuisine` — Maharashtra Tourism (`https://maharashtratourism.gov.in/`, root portal)
    - `assam-tourism-cuisine` — Assam Tourism (`https://assamtourism.gov.in/`, root portal)
    - `upstdc-cuisine` — UPSTDC (`https://www.upstdc.co.in/`, root portal)
    - `rajasthan-tourism-cuisine` — Rajasthan Tourism (`https://www.tourism.rajasthan.gov.in/`, root portal)
    - `hptdc-cuisine` — HPTDC (`https://hptdc.hp.gov.in/`, root portal — canonical redirect from `hptdc.in`)
    - `kerala-tourism-food` — Kerala Tourism Food (`https://www.keralatourism.org/kerala-food/`, cuisine-specific page)
- **Schema safety & gaps:** Database `CHECK` constraints enforce `is_restaurant_menu = false`, `menu_prices_available = false`, `allergen_certification_available = false`, and `nutrition_data_available = false`. Traditional dishes listed under each state are **cultural references only**, never verified ingredient/allergen disclosures or restaurant menus.
- **SQL execution order (Supabase SQL Editor):**
  1. `supabase/migrations/202612250006_menulens_schema_and_rls.sql` _(Migration 006 — base schema)_
  2. `supabase/migrations/202612270006_menulens_official_multistate.sql` _(Migration 013 — creates read-only `public.menulens_official_sources`)_
  3. `supabase/seed_menulens_official.sql` _(9 verified portals across 6 states, zero fake menus/prices/allergens/nutrition)_
