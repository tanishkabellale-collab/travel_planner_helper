# Feature Specifications

All five platform features have modular boundaries registered under `src/features/` and appear in the dashboard navigation registry. Each feature separates verified, community-reported, and simulated demo records using the shared `DataProvenance` contract (`verified`, `community-reported`, `simulated`, `unknown`) defined in `src/types/index.ts`.

---

## 1. Smart Connectivity Finder (Feature #1)

- **Module path:** `src/features/connectivity/`
- **Planned route:** `/features/connectivity`
- **Current implementation status:** **Planned** (Phase 0 `index.ts` descriptor and `ConnectivitySpotStub` type boundary only; no UI, API, or database tables implemented)
- **Problem addressed:** Travelers arriving in unfamiliar cities struggle to locate reliable, work-friendly Wi-Fi or dependable mobile signal when they need to navigate, book transit, or work remotely.
- **Target users:** Remote workers, digital nomads, solo travelers, and international visitors without local SIM coverage.
- **Planned functionality:**
  - Spatial search for nearby Wi-Fi hotspots and connectivity-friendly venues.
  - Filter by venue type, access type (free/customer-only), and reported speed/stability.
  - Display clear provenance badges separating verified venue reports from community-reported or simulated demo entries.
- **Expected data requirements:**
  - Geographic coordinates (latitude/longitude for PostGIS proximity queries).
  - Venue name, category, connectivity notes, optional speed/reliability metrics, and `ProvenanceMetadata`.
- **Planned integrations:**
  - Leaflet + OpenStreetMap for interactive map rendering (deferred until Feature #1).
  - Supabase PostgreSQL + PostGIS for radius/bounding-box queries.

---

## 2. PowerMap (Feature #3)

- **Module path:** `src/features/powermap/`
- **Routes:** `/features/powermap`, `/features/powermap/[id]`
- **API routes:** `GET /api/powermap`, `GET /api/powermap/[id]`, `POST /api/powermap/[id]/reports`, `GET /api/powermap/plug-guides`
- **Current implementation status:** **Implemented (Demo Data)** — Interactive Leaflet + OpenStreetMap explorer, location detail view, Supabase PostgreSQL + PostGIS backend, authenticated community status reporting, and country plug compatibility guide backed by fictional Pune demo data (`is_demo = true`, `verification_status = 'simulated'`).
- **Problem addressed:** Dead phones or laptops during long travel days can cut off boarding passes, maps, and payments; finding accessible outlets and knowing local plug/voltage standards is often guesswork.
- **Target users:** Commuters, transit travelers, remote workers, and international travelers carrying multi-device gear.
- **Implemented functionality:**
  - Interactive Leaflet + OpenStreetMap map synced with scrollable charging-point cards on desktop and a List/Map toggle on mobile.
  - Text search by venue name, area, or address, plus filters for port type (`usb-c`, `usb-a`, `ac-socket`, `fast-charge`), access (`free`, `paid`), and reported status (`working`, `occupied`, `unknown`).
  - "Sort Nearby" using browser geolocation (falling back to Pune center `18.5362, 73.8615`, 15 km radius) backed by PostGIS (`get_nearby_powermap_locations`) with a clamped Haversine fallback.
  - Location detail view (`/features/powermap/[id]`) with OpenStreetMap directions links, socket/USB-A/USB-C/operating-hours metadata, recent community reports, and an authenticated form (`POST /api/powermap/[id]/reports`) to submit live status updates (`working`, `occupied`, `unknown`) that trigger-update the parent location's `reported_status` and `last_reported_at`.
  - Country plug compatibility guide (`public.country_plug_guides` / `GET /api/powermap/plug-guides`) covering plug types, voltage, frequency, and adapter notes.
- **Database tables (Migration 004):**
  - `public.powermap_locations`, `public.powermap_reports`, and `public.country_plug_guides` with RLS, `anon`/`authenticated` `SELECT` grants on published rows, and authenticated user `INSERT` policies for community reports.
- **Seeded demo dataset (`supabase/seed_powermap.sql` / `scripts/seed-powermap.mjs`):**
  - 20 fictional Pune charging locations, 50 simulated community reports, and 10 country plug compatibility guides (`is_demo = true`, `verification_status = 'simulated'`). Not verified real-world facility telemetry.

---

## 3. VerifiedCareFinder (Feature #4)

- **Module path:** `src/features/verified-care/`
- **Planned route:** `/features/verified-care`
- **Current implementation status:** **Planned** (Phase 0 `index.ts` descriptor and `CareFacilityStub` type boundary only; no UI, API, or database tables implemented)
- **Problem addressed:** Finding a legitimate clinic, urgent care center, or pharmacy abroad—especially one with clear hours, emergency info, or spoken language notes—is stressful and error-prone with unverified listings.
- **Target users:** International travelers, families traveling with dependents, and travelers with ongoing medical needs.
- **Planned functionality:**
  - Search nearby clinics, hospitals, and pharmacies by facility type and urgency.
  - Surface operating hours, spoken languages, and contact details when available.
  - Enforce strict provenance distinction so unverified or simulated placeholder data is never mistaken for verified medical directories.
- **Expected data requirements:**
  - Facility coordinates, category (clinic/pharmacy/urgent care), contact/hours metadata, language tags, and `ProvenanceMetadata` (including `source` and `verifiedAt` for verified records).
- **Planned integrations:**
  - Leaflet + OpenStreetMap for proximity display.
  - Supabase PostgreSQL + PostGIS; optional integration with open/public healthcare POI datasets (e.g., OpenStreetMap Overpass or public registries) in future phases.

---

## 4. MenuLens (Feature #5)

- **Module path:** `src/features/menulens/`
- **Route:** `/features/menulens`
- **API routes:** `GET /api/menulens`, `POST /api/menulens/extract`, `POST /api/menulens/translate`
- **Current implementation status:** **Implemented (Demo Data — Not Food-Safety Certified)** — Interactive Demo Menus A/B/C, consent-gated OCR/review flow, deterministic allergen & dietary rules engine, trilingual staff phrases (pending native review), and IndexedDB offline cache backed by Supabase `menulens_*` tables.
- **Implemented functionality:**
  - Fictional demo menu exploration (`Menu A – Detailed`, `Menu B – Names only`, `Menu C – Marathi`) alongside editable on-device `tesseract.js` (`eng+hin+mar`) Web Worker OCR and optional consent-gated server Vision API extraction (`MENULENS_VISION_API_KEY`). Uploaded photos stay in memory only and uploaded text is sanitized as untrusted data.
  - Deterministic evaluation (`Warning`, `Confirm`, `Likely`, `Unknown` — never declaring `"allergen-safe"`/`"allergen-free"`) across Indian vegetarian, vegan, user-defined Jain exclusions (`onion`, `garlic`, `root_vegetable`), explicit menu Halal statements, spice estimates, and 10 FSSAI-reference / app allergen categories plus granular peanut vs. tree-nut checks.
  - Full evidence traceability distinguishing `stated_on_menu` supporting text, illustrative `typical_recipe` (`typical`/`optional`), and `unknown` cross-contact / unlisted sulphite threshold risks.
  - Curated bilingual dish & glossary translation (with optional server translation key `MENULENS_TRANSLATE_API_KEY`), 20 trilingual staff-question cards visibly marked `Pending native review`, and native IndexedDB offline catalog caching (`safargo_menulens_v1`, excluding personal allergy profiles and uploaded images).
- **Database tables (Migration 006):** `menulens_allergens`, `menulens_ingredients`, `menulens_ingredient_allergens`, `menulens_dishes`, `menulens_dish_ingredients`, `menulens_menus`, `menulens_menu_items`, `menulens_item_evidence`, `menulens_staff_phrases`, `menulens_diet_rules`.
- **Implementation Plan:** [docs/features/feature-5/implementation-plan.md](features/feature-5/implementation-plan.md).

---

## 5. LocalPicks (Feature #6)

- **Module path:** `src/features/localpicks/`
- **Route:** `/features/localpicks`
- **API routes:**
  - `GET /api/localpicks` (query params: `q`, `area`, `category`, `tags`, `maxBudget`, `maxDuration`, `crowd`, `verifiedOnly`, `lat`, `lng`, `radius`, `asOf`)
  - `GET /api/localpicks/[id]`
  - `POST /api/localpicks/[id]/crowd`
  - `POST /api/localpicks/[id]/reviews` & `DELETE /api/localpicks/[id]/reviews`
  - `GET /api/localpicks/preferences` & `PUT /api/localpicks/preferences`
  - `GET /api/localpicks/saved`, `POST /api/localpicks/saved`, `DELETE /api/localpicks/saved`
  - `GET /api/localpicks/submissions`, `POST /api/localpicks/submissions`, & `PATCH /api/localpicks/submissions/[id]`
- **Current implementation status:** **Implemented (Synthetic Demo Data)** — Interactive Pune-region experience explorer with URL-first filtering, 6-factor deterministic ranking (`25%` authenticity, `25%` interest match, `15%` crowd preference with `0.85` renormalization when crowd is unknown/expired, `15%` host credibility, `10%` budget match, `10%` distance), Leaflet + OpenStreetMap map with generalized area circles for sensitive locations, experience details modal, saved bookmarks, preference persistence, and host submission / admin review workflows.
- **Problem addressed:** Generic tourist rankings push travelers toward crowded spots while hiding small-group neighborhood experiences, local craft workshops, and off-peak community spaces—or exposing sensitive residential/conservation coordinates.
- **Target users:** Independent travelers, weekend explorers, and repeat city visitors looking for transparent local picks.
- **Implemented functionality:**
  - Responsive desktop (sticky map + scrollable ranked cards) and mobile (`List`/`Map` toggle) explorer with URL-synced search, area, category, tag chips, budget, duration, crowd preference, verified-only toggle, distance radius, geolocation origin, and fixed-demo-clock option.
  - Imperative debounce controller and sequential request tracking so Filter Reset cleanly returns to `/features/localpicks` (39 approved seeded experiences) without timer or out-of-order response races.
  - Strict sensitive-location privacy protection (`public_latitude`/`public_longitude` and exact `distanceKm` remain `null`; UI renders an approximate dashed neighborhood zone only).
  - Account features (when signed in): save/unsave experiences, load/save filter preferences, log 30-day crowd levels, submit community reviews, submit new host listings, and admin approve/reject review queue.
- **Database tables (Migration 007):** `localpicks_hosts`, `localpicks_host_verifications`, `localpicks_categories`, `localpicks_tags`, `localpicks_experiences`, `localpicks_experience_tags`, `localpicks_reviews`, `localpicks_crowd_observations`, `localpicks_user_preferences`, `localpicks_saved_experiences`, `localpicks_host_submissions` + `get_nearby_localpicks_experiences` PostGIS/Haversine RPC.
- **Seeded demo dataset (`supabase/seed_localpicks.sql`):** 10 fictional hosts, 10 verifications (Host 4 expired relative to `2026-12-25T12:00:00Z`), 10 categories, 20 tags, 40 synthetic experiences (39 approved, 1 pending Experience #40 hidden from public discovery, 1 sensitive Baner Experience #5), 200 experience-tag mappings, 100 synthetic reviews, 80 crowd observations (Experience #3 omitted for unknown crowd), 40 demo bookmarks, and 1 pending host submission.
- **Verification & Remaining Unverified Checks:** Manually verified for filter reset, experience details, map interactions, saved experiences, preference persistence, and `GET /api/localpicks` PostGIS retrieval (`39` approved experiences). Authenticated non-admin vs. admin JWT RLS checks in Supabase SQL Editor, crowd-observation timestamp spoofing RLS tests, automated Chrome DevTools mobile/desktop UAT at `375px`/`1440px`, and live end-to-end crowd/review/host-submission write flows have not yet been executed in automated CI/browser tooling.
- **Implementation Plan:** [docs/features/feature-6/implementation-plan.md](features/feature-6/implementation-plan.md).
