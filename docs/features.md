# Feature Specifications (Planned Modules)

All five platform features have modular boundaries registered under `src/features/` and appear in the dashboard navigation registry. **None of the five features are implemented in Phase 0.**

Every future feature must classify its records using the shared `DataProvenance` contract (`verified`, `community-reported`, `simulated`, `unknown`) defined in `src/types/index.ts`.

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
- **Planned route:** `/features/menulens`
- **Current implementation status:** **Planned** (Phase 0 `index.ts` descriptor and `MenuAnalysisStub` type boundary only; no UI, API, or database tables implemented)
- **Problem addressed:** Travelers facing menus in unfamiliar scripts or regional dialects often cannot tell what a dish contains, risking unexpected allergens or dietary conflicts.
- **Target users:** Travelers with allergies or dietary restrictions (vegetarian, vegan, halal, kosher, nut/gluten sensitivities) and curious diners exploring local cuisine.
- **Planned functionality:**
  - Submit or inspect menu text/dish names to view plain-language explanations.
  - Highlight potential dietary tags and common allergen cues with explicit confidence/provenance labeling.
  - Keep medical/allergy disclaimers clear when results are automated or unverified.
- **Expected data requirements:**
  - Dish text or structured menu items, source language, translated/explained summary, dietary/allergen flags, and `ProvenanceMetadata`.
- **Planned integrations:**
  - Next.js API routes for server-side menu analysis requests.
  - Supabase PostgreSQL for optional saved dish/menu history scoped to authenticated users.

---

## 5. LocalPicks (Feature #6)

- **Module path:** `src/features/localpicks/`
- **Planned route:** `/features/localpicks`
- **Current implementation status:** **Planned** (Phase 0 `index.ts` descriptor and `LocalPickStub` type boundary only; no UI, API, or database tables implemented)
- **Problem addressed:** Generic tourist rankings crowd travelers into over-commercialized traps while hiding practical neighborhood spots, quiet work cafes, and local transit tips.
- **Target users:** Independent travelers, weekend explorers, and repeat city visitors looking for neighborhood-level recommendations.
- **Planned functionality:**
  - Browse neighborhood recommendations filtered by category, time of day, and travel context.
  - Separate curated/verified local tips from community-submitted or simulated entries via `DataProvenance`.
  - Allow authenticated travelers to bookmark or organize picks in future phases.
- **Expected data requirements:**
  - Place title, neighborhood/coordinates, category tags, brief local context note, and `ProvenanceMetadata`.
- **Planned integrations:**
  - Leaflet + OpenStreetMap for neighborhood exploration.
  - Supabase PostgreSQL + PostGIS and Supabase Auth for user-scoped bookmarks.
