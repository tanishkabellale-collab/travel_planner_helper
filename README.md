# Safar Go (Traveler Helper Platform)

> **Your trusted local guide, exactly when you need it.**

A modular, hackathon-ready travel assistance platform designed to help travelers solve practical, high-friction needs on the move.

---

## Problem Statement & Objectives

Travelers frequently rely on fragmented apps, unreliable crowd posts, or opaque listings when trying to find reliable internet, locate power outlets, identify trustworthy healthcare, understand unfamiliar restaurant menus, or discover authentic neighborhood spots.

**Safar Go** unifies these five utilities inside a single, modular workspace built around:

- **Independent feature modules** that can be developed, tested, and shipped one by one without cross-module coupling.
- **Explicit data provenance** (`verified`, `community-reported`, `simulated`, `unknown`) so travelers always know how trustworthy a record is.
- **Accessible, responsive UI** across mobile, tablet, and desktop viewports.
- **Safe defaults** for error handling, environment validation, Row Level Security (RLS), and cookie-based authentication.

---

## Current Implementation Status

> **Phase 0 (Foundation) and all five Safar Go modules — #1 (Smart Connectivity Finder), #3 (PowerMap), #4 (VerifiedCareFinder), #5 (MenuLens), and #6 (LocalPicks) — are implemented with simulated / synthetic demo data.**

| Area                                          | Status                           | Notes                                                                                                             |
| --------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Repository hygiene & env templates            | **Implemented**                  | `.gitignore`, `.env.example`, `.env.local` (gitignored)                                                           |
| Core Next.js + TypeScript + Tailwind setup    | **Implemented**                  | Next.js 16 App Router, strict TS, Tailwind CSS v4 tokens, Manrope font, Biome                                     |
| Modular feature boundaries & shared contracts | **Implemented**                  | `src/types/`, `src/lib/env.ts`, `src/lib/navigation.ts`, `src/features/registry.ts`                               |
| Error handling & health API                   | **Implemented**                  | `src/lib/errors.ts`, `ErrorBoundary`, `error.tsx`, `global-error.tsx`, `not-found.tsx`, `GET /api/health`         |
| Supabase authentication & session refresh     | **Implemented**                  | Browser/server clients, `src/proxy.ts`, `/login`, `/signup`, `/auth/callback`, `POST /api/auth/logout`            |
| Safar Go UI & responsive navigation           | **Implemented**                  | `AppShell`, `SiteHeader`, `MobileBottomNav`, Explore dashboard, UI primitives                                     |
| **Feature #1 — Smart Connectivity Finder**    | **Implemented (Demo Data)**      | `/connectivity`, `/connectivity/[id]`, `/api/connectivity*`, Leaflet + OSM, Supabase + PostGIS (`is_demo = true`) |
| **Feature #2 — Women-First Safety**           | **Implemented (Official Scope)** | `/features/women-safety`, ERSS 112 / WHL 181 / Pune helplines, device-only contacts & one-time location share     |
| **Feature #3 — PowerMap**                     | **Implemented (Demo Data)**      | `/features/powermap`, `/features/powermap/[id]`, `/api/powermap*`, Leaflet + OSM, Supabase + PostGIS, plug guides |
| **Feature #4 — VerifiedCareFinder**           | **Implemented (Demo Data)**      | `/features/verified-care`, `/features/verified-care/[id]`, `/api/verified-care*`, ranking + itemized fees         |
| **Feature #5 — MenuLens**                     | **Implemented (Demo Data)**      | `/features/menulens`, `/api/menulens*`, Tesseract.js OCR, deterministic rules, IndexedDB cache, staff phrases     |
| **Feature #6 — LocalPicks**                   | **Implemented (Demo Data)**      | `/features/localpicks`, `/api/localpicks*`, 6-factor scoring, Leaflet + OSM, PostGIS, sensitive area redaction    |
| **Feature #12 — Currency & Payment Helper**   | **Implemented (Official Scope)** | `/features/currency-helper`, manual FX/fee estimator, HDFC & ICICI schedules, RBI LRS cap, TCS/UPI notices        |
| **Feature #14 — Visa & Entry Requirements**   | **Implemented (Official Scope)** | `/features/visa-checker`, MEA 122 outbound + MHA 172 e-Visa + 5 curated records (UK, Singapore, 3 ILP states)     |
| **Feature #15 — Flight & Baggage Assist**     | **Implemented (Official Rules)** | `/features/flight-assist`, DGCA CAR Part II & IV rules engine, AirSewa steps, `Needs verification` limits         |
| **Feature #17 — Travel Insurance**            | **Implemented (Official Scope)** | `/features/travel-insurance`, 3 UIN policy wording comparison, claim checklist & IRDAI Bima Bharosa links         |

---

## Five Feature Modules

1. **Feature #1 — Smart Connectivity Finder** (`connectivity`): Search Pune demo WiFi hotspots, eSIM options, Local SIM counters, and offline connectivity tips on an interactive Leaflet + OpenStreetMap view backed by Supabase PostgreSQL + PostGIS. _**(Implemented with simulated demo data)**_
2. **Feature #2 — Women-First Safety** (`women-safety`): Tap-to-call India & Pune official emergency helplines (`112`, `181`, `1091`, `100`, `108`, `1098`, `1077`), honest `Needs verification` / `Unknown` status disclosures for Sakhi One Stop Centre and unobtained NCRB statistics (never assigning area safety scores), explicit user-initiated one-time geolocation share, and `localStorage`-only trusted contacts. _**(Implemented with official directory data — confirm local details directly)**_
3. **Feature #3 — PowerMap** (`powermap`): Locate fictional Pune demo public charging spots, filter by port type (USB-C, USB-A, AC Socket, Fast Charge), free/paid access, and reported status (`working`, `occupied`, `unknown`), sort nearby via geolocation + PostGIS, submit authenticated community status reports, and check the country plug compatibility guide. _**(Implemented with simulated demo data)**_
4. **Feature #4 — VerifiedCareFinder** (`verified-care`): Search fictional Pune doctors and facilities by specialty, Pune area preset/radius, max INR budget cap, verification state (`simulated_verified`, `pending`, `unverified`, `expired`), and simulated appointment slots, compare up to 3 profiles side-by-side, inspect itemized costs (`consultation + registration + booking`, flagging incomplete totals), and view explainable prototype ranking (35/25/20/15/5). _**(Implemented with simulated demo data)**_
5. **Feature #5 — MenuLens** (`menulens`): Inspect fictional regional Demo Menus A/B/C, run consent-gated on-device OCR (`tesseract.js` Web Worker for English/Hindi/Marathi) or optional server Vision extraction, edit and match dishes deterministically, apply dietary/allergen/Jain filters with `stated_on_menu` vs. `typical_recipe` vs. `unknown` evidence breakdowns, view trilingual staff-question cards (awaiting native review), and browse cached records offline via IndexedDB. _**(Implemented with fictional demo data — not food-safety certified)**_
6. **Feature #6 — LocalPicks** (`localpicks`): Discover Pune-region neighborhood experiences, workshops, and off-peak community spots ranked deterministically across 6 weighted factors (authenticity, interest match, crowd preference with unknown-crowd renormalization, host credibility, budget, and distance), backed by Supabase PostgreSQL + PostGIS, Leaflet + OSM maps with generalized zones for sensitive spots, user bookmarks, preferences, crowd logs, and host submissions. _**(Implemented with synthetic demo data)**_
7. **Feature #12 — Currency & Payment Helper** (`currency-helper`): Manual FX & bank fee estimator built from fetched HDFC Bank and ICICI Bank debit card charge schedules, DCC warnings, RBI LRS annual limit (`USD 250,000`), Cyber Crime `1930` callout, and honest `Needs verification` / `Unknown` labels for FBIL reference rates, SBI Travel Card, TCS limits, and NPCI UPI International coverage. _**(Implemented with official sourced schedules — enter live FX rate from your bank/FBIL)**_
8. **Feature #14 — Visa & Entry Requirements** (`visa-checker`): Official-source visa & permit reference across Indian outbound destinations (122 MEA records + curated UK & Singapore), foreign visitors to India e-Visa fee schedules (172 MHA nationalities), and 3 indexed Indian Inner Line Permit portals (Nagaland, Arunachal Pradesh, Mizoram), with a `30d` freshness window, HTML entity decoding, non-tourism MEA downgrade to `Needs verification`, and strict `Unknown` labelling where data is unconfirmed. _**(Implemented within documented dataset scope only — verify current rules on linked portals)**_
9. **Feature #15 — Flight & Baggage Assist** (`flight-assist`): Interactive DGCA CAR Section 3, Series M (Part IV Rev. 4 & Part II Ticket Refunds) and AirSewa guidance across denied boarding, cancellation, delay, downgrade, refund/look-in, and checked-baggage issues with interactive evidence checklists, source freshness checks (`30d` window), and explicit `Needs verification` / `Unknown` labels for unverified international baggage limits and mixed-header Part II clauses. _**(Implemented with official sourced rules — verify current airline tariffs directly)**_
10. **Feature #17 — Travel Insurance** (`travel-insurance`): Factual comparison of three official Indian international travel policy wordings (Tata AIG `TATTIOP25040V042425`, Bajaj Travel Ace `BAJTIOP24008V022324`, Go Digit `GODTIOP24172V012324`), highlighting pre-existing disease lookbacks, free-look terms, exclusions, supplementary HDFC ERGO FAQ limitations (`Needs verification`), IRDAI Bima Bharosa escalation link, and an interactive claim checklist. _**(Implemented with official policy wordings — no pricing, rankings, or sales)**_

See [docs/features.md](docs/features.md) for detailed scope, expected data requirements, and planned integrations for each module.

---

## Technology Stack

- **Framework:** Next.js `16.5.3` (App Router, `src/` directory, `src/proxy.ts`)
- **UI Library:** React `19.3.1`
- **Language:** TypeScript `5.9.x` (`strict: true`, `noUncheckedIndexedAccess: true`)
- **Styling:** Tailwind CSS `4.x` (`@tailwindcss/postcss`) with Safar Go design tokens
- **Authentication & Database:** Supabase Auth, Supabase PostgreSQL + PostGIS (`@supabase/supabase-js`, `@supabase/ssr`)
- **Maps:** Leaflet (`1.9.4`) and OpenStreetMap
- **Linting & Formatting:** Biome `2.6.x` (`biome.json`)
- **Version Control & Hosting:** GitHub and Vercel

---

## Architecture Overview

- **Feature isolation:** Each module lives in `src/features/<slug>/` with its own `index.ts` and `types.ts`, aggregated exclusively through `src/features/registry.ts` and `src/lib/navigation.ts`.
- **Server/client separation:** Server Components (`src/app/page.tsx`, `/connectivity`, `/features/powermap`, `/features/verified-care`, `/features/menulens`, `/features/localpicks`, `/login`, `/signup`) fetch auth/database data via `getCurrentUser()` and server query helpers, passing plain serializable props to Client Components.
- **Database & Spatial Search:** Feature #1 queries `public.connectivity_locations` and `public.connectivity_plans` through `src/features/connectivity/lib/connectivity-queries.ts` and `/api/connectivity*`, Feature #3 (PowerMap) queries `public.powermap_locations`, `public.powermap_reports`, and `public.country_plug_guides` through `src/features/powermap/` and `/api/powermap*`, Feature #4 (VerifiedCareFinder) queries the `care_*` tables behind `VerifiedCareDataSource` (`src/features/verified-care/lib/care-repository.ts`) and `/api/verified-care*` (using PostGIS `ST_DWithin`/`ST_Distance` when available with Haversine fallback), Feature #5 (MenuLens) queries the `menulens_*` tables behind `MenuLensDataSource` (`src/features/menulens/lib/menulens-repository.ts`) and `/api/menulens*` with pure deterministic rule evaluation (`src/features/menulens/lib/menulens-rules.ts`), and Feature #6 (LocalPicks) queries the `localpicks_*` tables through `src/features/localpicks/lib/localpicks-repository.ts` and `/api/localpicks*` with deterministic 6-factor scoring (`src/features/localpicks/lib/localpicks-scoring.ts`) and sensitive-coordinate redaction.
- **Simulated Demo Labelling:** Seeded Pune locations, plans, charging points, seeded community reports, plug guides, VerifiedCareFinder records, MenuLens dishes/menus/phrases, and LocalPicks hosts/experiences/reviews/crowd observations carry explicit `is_demo = true` / `is_synthetic = true` / `fictional = true` flags and safety/limitation banners—never represented as certified real-world directories or food-safety clearance.

For full architectural details and diagrams, see [docs/architecture.md](docs/architecture.md).

---

## Folder Structure

```text
travel_planner_helper/
├── docs/
│   ├── features/
│   │   ├── feature-5/
│   │   │   └── implementation-plan.md  # Menu Lens analysis & phased architecture plan
│   │   └── feature-6/
│   │       └── implementation-plan.md  # Local Picks phased implementation plan
│   ├── architecture.md                 # System architecture, auth flow & Mermaid diagram
│   ├── development-guide.md            # Workflow, conventions, verification & git rules
│   └── features.md                     # Detailed specification for the 5 modules
├── scripts/
│   ├── seed-connectivity.mjs           # Optional CLI upsert script for Feature #1
│   ├── seed-menulens.mjs               # Optional CLI upsert script for MenuLens
│   ├── seed-powermap.mjs               # Optional CLI upsert script for PowerMap
│   └── seed-verified-care.mjs          # Optional CLI upsert script for VerifiedCareFinder
├── supabase/
│   ├── migrations/
│   │   ├── 202612250001_connectivity_schema_and_rls.sql
│   │   ├── 202612250002_postgis_nearby_support.sql
│   │   ├── 202612250003_connectivity_read_permissions.sql
│   │   ├── 202612250004_powermap_schema_rls_and_postgis.sql
│   │   ├── 202612250005_verified_care_schema_and_rls.sql
│   │   ├── 202612250006_menulens_schema_and_rls.sql
│   │   └── 202612250007_localpicks_schema_rls_and_postgis.sql
│   ├── README.md                       # Database setup & PostGIS verification notes
│   ├── seed.sql                        # Repeatable Feature #1 Pune demo dataset
│   ├── seed_localpicks.sql             # Repeatable Local Picks Pune demo dataset
│   ├── seed_menulens.sql               # Repeatable MenuLens fictional demo dataset
│   ├── seed_powermap.sql               # Repeatable PowerMap Pune demo dataset
│   └── seed_verified_care.sql          # Repeatable VerifiedCareFinder demo dataset
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── auth/callback/route.ts  # Email confirmation & OTP callback
│   │   │   ├── login/page.tsx          # Sign-in page
│   │   │   └── signup/page.tsx         # Sign-up page
│   │   ├── api/
│   │   │   ├── auth/logout/route.ts    # Server cookie sign-out endpoint
│   │   │   ├── connectivity/           # GET /api/connectivity, /[id], /plans
│   │   │   ├── health/route.ts         # Safe health check endpoint
│   │   │   ├── localpicks/             # /api/localpicks, /[id], /crowd, /reviews, /preferences, /saved, /submissions
│   │   │   ├── menulens/               # GET /api/menulens, POST /extract & /translate
│   │   │   ├── powermap/               # GET /api/powermap, /[id], /plug-guides & POST /[id]/reports
│   │   │   └── verified-care/          # GET /api/verified-care, /[id]
│   │   ├── connectivity/
│   │   │   ├── [id]/page.tsx           # Location details & demo plans view
│   │   │   └── page.tsx                # Stay Connected — Smart Connectivity Finder
│   │   ├── features/
│   │   │   ├── currency-helper/        # Currency & Payment Helper calculator & fee schedules
│   │   │   ├── flight-assist/          # Flight & Baggage Assist rights & evidence explorer
│   │   │   ├── localpicks/             # LocalPicks interactive experience explorer
│   │   │   ├── menulens/               # MenuLens interactive explorer
│   │   │   ├── powermap/               # PowerMap explorer & location detail routes
│   │   │   ├── travel-insurance/       # Travel Insurance wording comparison & claim checklist
│   │   │   ├── verified-care/          # VerifiedCareFinder explorer & doctor detail routes
│   │   │   ├── visa-checker/           # Visa & Entry Requirements explorer (/features/visa-checker)
│   │   │   └── women-safety/           # Women-First Safety helplines & device-only tools
│   │   ├── error.tsx                   # Route-level error boundary
│   │   ├── global-error.tsx            # Root fallback error boundary
│   │   ├── globals.css                 # Tailwind v4 & Safar Go tokens
│   │   ├── layout.tsx                  # Root layout & Manrope / JetBrains Mono fonts
│   │   ├── not-found.tsx               # Custom 404 page
│   │   └── page.tsx                    # Explore dashboard & nearby map preview
│   ├── components/
│   │   ├── auth/                       # AuthForm, SignOutButton
│   │   ├── dashboard/                  # ExploreSearchHero, ModuleGrid, NearbyMapPreview
│   │   ├── layout/                     # AppShell, SiteHeader, MobileBottomNav, MobileNav, etc.
│   │   └── ui/                         # Badge, Button, Card, ErrorBoundary, Icons, Input, StateViews
│   ├── features/
│   │   ├── connectivity/               # Feature #1 components, queries, validation, offline tips
│   │   ├── currency-helper/            # Feature #12 RBI/bank schedules, estimator & UI
│   │   ├── flight-assist/              # Feature #15 DGCA rules, freshness helpers & UI explorer
│   │   ├── localpicks/                 # Feature #6 scoring, URL controller, repository & UI
│   │   ├── menulens/                   # Feature #5 rules, Tesseract OCR, vision/translate adapters, IndexedDB & UI
│   │   ├── powermap/                   # Feature #3 components, queries, validation, plug guides, Leaflet map
│   │   ├── travel-insurance/           # Feature #17 UIN policy wordings, IRDAI portal & claim checklist
│   │   ├── verified-care/              # Feature #4 pricing, verification, ranking, repository & UI
│   │   ├── visa-checker/               # Feature #14 MEA/MHA/ILP datasets, lookup, freshness & UI
│   │   ├── women-safety/               # Feature #2 helplines, OSC/NCRB notices & local contacts
│   │   ├── README.md                   # Feature module integration contract
│   │   └── registry.ts                 # Central module catalog
│   ├── lib/
│   │   ├── supabase/                   # browser client, server client, proxy session helper
│   │   ├── auth.ts                     # Redirect sanitization & safe auth error mapping
│   │   ├── env.ts                      # Non-crashing env validation
│   │   ├── errors.ts                   # AppError, apiSuccess, apiError
│   │   └── navigation.ts               # Centralized navigation registry
│   ├── types/
│   │   └── index.ts                    # Shared API, error, provenance & feature types
│   └── proxy.ts                        # Next.js 16 proxy entrypoint for session refresh
├── .env.example                        # Safe environment template
├── .gitignore                          # Excludes .env.local, node_modules, .next, etc.
├── biome.json                          # Formatter & linter configuration
├── next.config.ts
├── package.json
├── postcss.config.mjs
└── tsconfig.json                       # Strict TypeScript with @/* alias
```

---

## Local Installation & Setup

### Prerequisites

- Node.js `>= 20.9.0` (verified on `v24.20.0`)
- npm (verified on `11.19.0`)

### Steps

1. Navigate to the project root (the synced repository folder):

   ```bash
   cd travel_planner_helper
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy the environment template to `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

4. Configure your Supabase project values in `.env.local`.
5. Apply the Supabase database migrations and seed data (see **Supabase Database Setup** below).
6. Start the development server:

   ```bash
   npm run dev
   ```

7. Open `http://localhost:3000`, `http://localhost:3000/connectivity`, `http://localhost:3000/features/powermap`, `http://localhost:3000/features/verified-care`, `http://localhost:3000/features/menulens`, and `http://localhost:3000/features/localpicks`.

---

## Environment Variable Configuration

Environment variables are validated in `src/lib/env.ts` without crashing when optional Supabase or external Menu Lens keys are missing.

| Variable                        | Scope       | Required                                 | Purpose                                              |
| ------------------------------- | ----------- | ---------------------------------------- | ---------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`          | Public      | No (defaults to `http://localhost:3000`) | Base URL for metadata & auth callback redirects      |
| `NEXT_PUBLIC_SUPABASE_URL`      | Public      | For auth & feature DB queries            | Supabase project URL                                 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public      | For auth & feature DB queries            | Supabase publishable or legacy anon key              |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server-only | Optional (CLI seed scripts only)         | Reserved for CLI seeding / privileged server scripts |
| `MENULENS_VISION_API_KEY`       | Server-only | Optional (Tesseract.js runs without key) | Enables consented server-side Menu Lens Vision OCR   |
| `MENULENS_VISION_API_URL`       | Server-only | Optional                                 | OpenAI-compatible Vision API endpoint URL            |
| `MENULENS_VISION_MODEL`         | Server-only | Optional                                 | Model identifier for Vision OCR (`gpt-4o-mini`)      |
| `MENULENS_TRANSLATE_API_KEY`    | Server-only | Optional (glossary fallback if omitted)  | Enables optional server-side Menu Lens translation   |
| `MENULENS_TRANSLATE_API_URL`    | Server-only | Optional                                 | OpenAI-compatible translation endpoint URL           |
| `MENULENS_TRANSLATE_MODEL`      | Server-only | Optional                                 | Model identifier for translation (`gpt-4o-mini`)     |

Never commit `.env.local` or real credentials. Only `.env.example` (containing placeholders) is tracked by Git.

---

## Supabase Setup & Authentication

1. Create a Supabase project and copy your **Project URL** and **Publishable / Anon Key** into `.env.local`.
2. In the Supabase Dashboard, open **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:3000`.
   - Add `http://localhost:3000/auth/callback` under **Redirect URLs** (plus your Vercel production callback URL when deployed).
3. Under **Authentication → Providers → Email**, ensure the Email provider is enabled.
4. Auth routes:
   - `/signup` — email/password registration with email confirmation prompt
   - `/login` — email/password sign-in with safe redirect validation (`sanitizeRedirectPath`)
   - `/auth/callback` — handles PKCE `code` exchange and OTP `token_hash` verification
   - `POST /api/auth/logout` — server-side sign-out clearing auth cookies

---

## Supabase Database Setup (Feature #1)

Run the SQL files in your Supabase Dashboard → **SQL Editor** in this exact order:

1. **`supabase/migrations/202612250001_connectivity_schema_and_rls.sql`**
   - Creates `public.connectivity_locations` and `public.connectivity_plans` with check constraints, indexes, `updated_at` triggers, and Row Level Security (`SELECT` restricted to `is_published = true`; writes restricted to admins with `app_metadata.role = 'admin'`).
2. **`supabase/migrations/202612250002_postgis_nearby_support.sql`**
   - Checks `pg_available_extensions` for `postgis`. If available, enables PostGIS, adds a trigger-maintained `location_geog` (`geography(Point, 4326)`) column + GiST index, and creates the `SECURITY INVOKER` nearby RPC `public.get_nearby_connectivity_locations`. Falls back cleanly to a clamped Haversine RPC if PostGIS is unavailable.
3. **`supabase/migrations/202612250003_connectivity_read_permissions.sql`**
   - Grants `USAGE` on `schema public` and least-privilege `SELECT` on both connectivity tables to `anon` and `authenticated` so RLS policies can evaluate public reads.
4. **`supabase/seed.sql`**
   - Repeatable (`ON CONFLICT (slug) DO UPDATE`) Pune demo dataset seeding 10 locations (Cafés, Hotels, Libraries, Airport, Coworking, Connectivity Hub) and 4 demo eSIM/Local SIM plans. Every seeded row is flagged `is_demo = true` (`verification_status = 'simulated'`).
   - _(Optional CLI alternative)_: Set `SUPABASE_SERVICE_ROLE_KEY` temporarily in `.env.local` and run `node scripts/seed-connectivity.mjs`.

## Supabase Database Setup (Feature #3 — PowerMap)

After completing Migrations 001–003, run Migration 004 and the PowerMap seed file in Supabase Dashboard → **SQL Editor**:

1. **`supabase/migrations/202612250004_powermap_schema_rls_and_postgis.sql`**
   - Creates `public.powermap_locations`, `public.powermap_reports`, and `public.country_plug_guides` with check constraints, indexes, `updated_at` triggers, and Row Level Security.
   - Grants `USAGE` on `schema public` and `SELECT` on published records to `anon` and `authenticated`, plus `INSERT` on `public.powermap_reports` to `authenticated` users (`auth.uid() = user_id`, `is_demo = false`, `verification_status = 'community_reported'`); triggers keep parent `reported_status` and `last_reported_at` current on new reports.
   - Adds a trigger-maintained `location_geog` (`geography(Point, 4326)`) column + GiST index and the `SECURITY INVOKER` nearby RPC `public.get_nearby_powermap_locations` (with clamped Haversine fallback).
2. **`supabase/seed_powermap.sql`**
   - Repeatable Pune demo dataset seeding 20 fictional charging locations, 50 simulated community status reports, and 10 country plug compatibility guides. All seeded rows are flagged `is_demo = true` (`verification_status = 'simulated'`) and represent simulated demo data only.
   - _(Optional CLI alternative)_: Set `SUPABASE_SERVICE_ROLE_KEY` temporarily in `.env.local` and run `node scripts/seed-powermap.mjs`.

### Feature #3 — PowerMap Routes, APIs & Capabilities

- **UI Routes:** `/features/powermap` (interactive Leaflet + OSM map, search, port/access/status filters, geolocation + PostGIS nearby sorting, Country Plug Compatibility Guide, mobile List/Map toggle) and `/features/powermap/[id]` (location specs, OSM directions link, community status reporting form).
- **API Routes:** `GET /api/powermap` (`q`, `port`, `access`, `status`, `lat`, `lng`, `radius`), `GET /api/powermap/[id]`, `POST /api/powermap/[id]/reports` (authenticated), and `GET /api/powermap/plug-guides`.

## Supabase Database Setup (Feature #4 — VerifiedCareFinder)

After completing Migrations 001–004, run Migration 005 and the VerifiedCareFinder seed file in Supabase Dashboard → **SQL Editor**:

1. **`supabase/migrations/202612250005_verified_care_schema_and_rls.sql`**
   - Creates `public.care_specialties`, `public.care_facilities`, `public.care_doctors`, `public.care_fees` (nullable fee components so missing values stay unknown rather than zero), `public.care_availability` (explicit `demo_anchor_date` and `Asia/Kolkata` timezone), `public.care_verifications`, and `public.care_reviews`.
   - Enables RLS with read-only `SELECT` grants on published rows for `anon` and `authenticated`, and admin-only write policies.
   - Adds a trigger-maintained `location_geog` (`geography(Point, 4326)`) column + GiST index on `public.care_facilities` and the `SECURITY INVOKER` nearby RPC `public.get_nearby_care_facilities` (with clamped Haversine fallback).
2. **`supabase/seed_verified_care.sql`**
   - Repeatable Pune demo dataset (`ON CONFLICT ... DO UPDATE`) adapted from `Feature4_Dummy_Dataset_Supabase.zip`: 12 specialties, 30 fictional clinics, 100 fictional doctors, 100 fee schedules, 300 simulated availability slots (`demo_anchor_date = '2026-12-25'`, `Asia/Kolkata`), 100 verification records (`simulated_verified`, `pending`, `unverified`, `expired`), and 298 synthetic reviews. Every record is flagged `is_demo = true` (`is_synthetic = true` on care entities) and labeled **Simulated data** in the UI.
   - _(Optional CLI alternative)_: Set `SUPABASE_SERVICE_ROLE_KEY` temporarily in `.env.local` and run `node scripts/seed-verified-care.mjs`.

### Feature #4 — VerifiedCareFinder Routes, APIs & Capabilities

- **UI Routes:** `/features/verified-care` (specialty/area/radius/budget/availability filters, explainable 35/25/20/15/5 weighted ranking, side-by-side comparison up to 3 profiles, Leaflet + OSM map, discovery-only & `112 / 108` emergency disclaimers) and `/features/verified-care/[id]` (clinic map, credential evidence details, itemized INR fee breakdown, and non-transactional simulated slot preview).
- **API Routes:** `GET /api/verified-care` (`q`, `specialty`, `area`, `lat`, `lng`, `radius`, `maxBudget`, `includeUnknownFees`, `day`, `time`, `verification`) and `GET /api/verified-care/[id]`.

## Supabase Database Setup (Feature #5 — MenuLens)

After completing Migrations 001–005, run Migration 006 and the MenuLens seed file in Supabase Dashboard → **SQL Editor**:

1. **`supabase/migrations/202612250006_menulens_schema_and_rls.sql`**
   - Adapts the standalone Menu Lens dataset into `public.menulens_*` tables: `menulens_allergens`, `menulens_ingredients`, `menulens_ingredient_allergens`, `menulens_dishes`, `menulens_dish_ingredients`, `menulens_menus`, `menulens_menu_items`, `menulens_item_evidence`, `menulens_staff_phrases`, and `menulens_diet_rules`.
   - Enforces read-only `SELECT` access on published rows for `anon` and `authenticated`, restricts writes to admins, and never persists user photos or allergy profiles.
2. **`supabase/seed_menulens.sql`**
   - Repeatable fictional demo dataset seeding 10 allergen codes (8 FSSAI packaged-food reference + sesame/mustard), 55 ingredients, 22 ingredient-allergen links, 50 regional dishes, 232 dish-ingredient links (`typical`/`optional`), 3 fictional menus (Menu A Detailed, Menu B Names-only, Menu C Marathi), 15 demo items, 248 evidence rows (`stated_on_menu`, `typical_recipe`, `unknown`), 3 diet rules, and 20 trilingual staff-question phrases (`review_status = 'pending'` preserved until native-speaker review).
   - _(Optional CLI alternative)_: Set `SUPABASE_SERVICE_ROLE_KEY` temporarily in `.env.local` and run `node scripts/seed-menulens.mjs`.

### Feature #5 — MenuLens Routes, Capabilities & Safety Model

- **UI Route:** `/features/menulens` (Demo Menus A/B/C switcher, Consent-Gated OCR upload/review with on-device `tesseract.js` Web Worker `eng+hin+mar` fallback, deterministic dietary/allergen/Jain controls, evidence breakdown drawers, trilingual staff phrases, and native IndexedDB offline cache `safargo_menulens_v1`).
- **API Routes:** `GET /api/menulens`, `POST /api/menulens/extract` (consent required; transient in-memory Vision processing only), and `POST /api/menulens/translate` (curated dish/glossary fallback when no API key is configured).
- **Safety & Limitations:** AI never decides dietary suitability or allergen status. Results report `Warning`, `Confirm`, `Likely`, or `Unknown` (`never` `"allergen-safe"`/`"allergen-free"`), treat unknown sulphites as `Unknown` (never `< 10 mg/kg`), show Halal certification only when stated on the menu, keep uploaded photos and allergy profiles in memory only, and preserve `Pending native review` status on all 20 staff phrases until native speakers review Hindi/Marathi wording.

## Supabase Database Setup (Feature #6 — Local Picks)

After completing Migrations 001–006, run Migration 007 and the Local Picks seed file in Supabase Dashboard → **SQL Editor**:

1. **`supabase/migrations/202612250007_localpicks_schema_rls_and_postgis.sql`**
   - Creates 11 `public.localpicks_*` tables: `localpicks_hosts`, `localpicks_host_verifications`, `localpicks_categories`, `localpicks_tags`, `localpicks_experiences`, `localpicks_experience_tags`, `localpicks_reviews`, `localpicks_crowd_observations`, `localpicks_user_preferences`, `localpicks_saved_experiences`, and `localpicks_host_submissions`.
   - Enforces least-privilege RLS: `anon` and `authenticated` can read only approved published listings (`status = 'approved' and is_published = true`); `localpicks_user_preferences`, `localpicks_saved_experiences`, and `localpicks_host_submissions` deny `anon` access; crowd observation inserts enforce a valid window (`observed_at` within 1 day past to 5 minutes future, `expires_at <= observed_at + 30 days`, `is_published = true`); host submissions/approvals require `app_metadata.role = 'admin'`.
   - Adds a trigger-maintained `location_geog` (`geography(Point, 4326)`) column + GiST index and the `SECURITY INVOKER` `public.get_nearby_localpicks_experiences` RPC (with clamped Haversine fallback), never exposing pinpoint coordinates for `sensitive = true` entries.
2. **`supabase/seed_localpicks.sql`**
   - Repeatable Pune-region synthetic demo dataset: 10 fictional hosts, 10 host verifications (Host 4 expired relative to `2026-12-25T12:00:00Z`), 10 categories, 20 tags, 40 synthetic experiences (39 approved, 1 pending Experience #40 hidden from public discovery, 1 sensitive Baner Experience #5 with `NULL` public coordinates), 200 experience-tag mappings, 100 synthetic reviews, 80 crowd observations (Experience #3 omitted for unknown crowd), 40 demo bookmarks, and 1 pending host submission.

### Feature #6 — Local Picks Routes, Ranking & Verification Notes

- **UI Route:** `/features/localpicks` (responsive desktop map + scrollable ranked cards, mobile `List`/`Map` toggle, URL-first filters with imperative debounce & reset controller, detail modal, crowd/review logs, saved experiences, preference persistence, host submission form, and admin approval queue).
- **API Routes:** `GET /api/localpicks`, `GET /api/localpicks/[id]`, `POST /api/localpicks/[id]/crowd`, `POST/DELETE /api/localpicks/[id]/reviews`, `GET/PUT /api/localpicks/preferences`, `GET/POST/DELETE /api/localpicks/saved`, `GET/POST /api/localpicks/submissions`, and `PATCH /api/localpicks/submissions/[id]`.
- **Ranking & Privacy Model:** Filters hard requirements first (`approved`, `is_published`, budget, duration, verification, area, category, query, radius), then ranks deterministically (`25%` authenticity, `25%` interest match, `15%` crowd preference renormalizing to `0.85` when crowd is unknown/expired, `15%` host credibility, `10%` budget match, `10%` distance). Sensitive entries always redact exact public coordinates and exact `distanceKm` (`null`), displaying an approximate generalized area zone only.
- **Verified Behavior vs. Remaining Unverified Checks:**
  - _Verified:_ Migration 007 + `seed_localpicks.sql` schema/idempotency/RLS-enabled checks, `GET /api/localpicks` live PostGIS retrieval of all 39 approved experiences, manual acceptance testing of filter reset, experience details, map interactions, saved experiences, and preference persistence, plus automated unit/regression suites (`localpicks-phase1-sql.test.ts`, `localpicks-scoring.test.ts`, `localpicks-phase3.test.ts`, `localpicks-phase5-reset.test.ts`).
  - _Unverified / Pending:_ Live Supabase SQL Editor role simulations for authenticated non-admin vs. admin JWT RLS enforcement and crowd-spoofing rejection, automated Chrome DevTools responsive UAT at `375px`/`1440px` (unavailable in local DevTools environment), and live end-to-end crowd/review/host-submission write transactions.

---

## Available npm Commands

Defined in `package.json`:

| Command             | Action                                                     |
| ------------------- | ---------------------------------------------------------- |
| `npm run dev`       | Start the Next.js development server (`next dev`)          |
| `npm run build`     | Build the production application (`next build`)            |
| `npm run start`     | Start the production server (`next start`)                 |
| `npm run typecheck` | Run strict TypeScript checking (`tsc --noEmit`)            |
| `npm run lint`      | Run Biome formatting and lint checks (`biome check .`)     |
| `npm run format`    | Format project files with Biome (`biome format --write .`) |

---

## Development Roadmap

- **Phase 0 — Project Foundation:** Repository hygiene, Next.js + TypeScript + Tailwind setup, modular boundaries, error handling, Supabase Auth, shared UI/layout, and documentation. _(Complete)_
- **Phase 1 — Feature #1:** Smart Connectivity Finder (Leaflet/OpenStreetMap UI, Supabase schema/RLS/PostGIS, repeatable Pune demo seed). _(Complete)_
- **Phase 2 — Feature #3:** PowerMap (Leaflet/OpenStreetMap charging spots, port/access/status filters, nearby PostGIS sorting, authenticated community reporting, country plug compatibility guide, Pune demo seed). _(Complete)_
- **Phase 3 — Feature #4:** VerifiedCareFinder (100 fictional doctors, 30 fictional clinics, 12 specialties, itemized INR cost transparency, credential evidence state evaluation, 35/25/20/15/5 explainable ranking, side-by-side comparison, Supabase `care_*` schema/RLS/PostGIS). _(Complete)_
- **Phase 4 — Feature #5:** MenuLens (Fictional Demo Menus A/B/C, consent-gated `tesseract.js` local OCR & optional Vision extraction, editable review, deterministic FSSAI-reference allergen/diet/Jain rules, pending trilingual staff phrases, IndexedDB offline catalog cache). _(Complete)_
- **Phase 5 — Feature #6:** LocalPicks (Pune-region experience explorer, 6-factor scoring with unknown-crowd renormalization, generalized sensitive-location protection, Leaflet + OSM map, bookmarks, preferences, crowd/review/submission workflows, Supabase `localpicks_*` schema/RLS/PostGIS). _(Complete)_
