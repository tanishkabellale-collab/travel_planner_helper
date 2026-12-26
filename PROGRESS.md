# Travelerly — PROGRESS.md

**Phase:** Phases 1–7 complete — ready for launch setup (not deployed publicly)  
**Date:** 26 December 2026

## Phase 7 Done
- Added HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) in `next.config.ts`.
- Built DPDP-aligned Privacy Notice draft (`/privacy`), user data export (`GET /api/me/export`), and account deletion endpoint (`DELETE /api/me`).
- Added i18n baseline files in `src/lib/i18n/` (`en.json`, `hi.json`, `mr.json` — Hindi & Marathi marked `needs_human_review`).
- Wrote `docs/DEPLOYMENT.md`, `docs/SECURITY_REVIEW.md`, and updated `.env.example`.
- Ran Git history secret scan: 0 matches found.
- Verified: `typecheck` 0 errors, `lint` 0 errors, `test` 21/21 Vitest unit tests passed, `build` (Next.js 16.5.3 Turbopack) passed, and `test:e2e` 12/12 Playwright tests passed (Phases 1–7).

## Phase 6 Done
- Added server-side feature flag `ENABLE_COMPANIONS` (`src/lib/feature-flags.ts`, strictly OFF by default): hides Companions link from navigation, returns `notFound()` on `/companions`, and returns `404` from `/api/companions`.
- Built citation-only Travelerly Assistant (`/assistant` + `POST /api/assistant` + `src/lib/providers/assistant.ts`): relevance-scored verified-fact citations, emergency 112 redirect, prompt-injection defense, honest "don't know" fallback, and rate limiting.
- Built Reviews (`/reviews` — honest empty state, never invents ratings), Local Picks (`/explore/local-picks`), Crowd Levels (`/explore/crowds` labelled as estimates), and Feedback support case form (`/feedback`).
- Verified: `typecheck` 0 errors, `lint` 0 errors, `test` 21/21 passed, `build` passed.

## Phase 5 Done
- Added `supabase/migrations/0003_phase5_trips_cases.sql` (`trips`, `trip_items`, `cases` with strict owner-only RLS).
- Built Trip Cost Calculator (`/money/trip-cost` + unit-tested `src/lib/money/calculator.ts`).
- Built Fair Prices (`/money/fair-prices` — marks unverified fares `Unknown`), Fees/UPI/Forex (`/money/fees` — cites 1930 cyber fraud helpline & avoids invented rates), Local Transport (`/transport`), and Flights & Baggage checklist (`/transport/flights`).
- Built My Trips (`/trips` + `/api/trips`), Calendar (`/trips/calendar`), Visas & Documents (`/trips/documents` linking official `indianvisaonline.gov.in`), Insurance checklist (`/trips/insurance`), and owner-scoped Support Cases API (`/api/cases`).
- Verified: `typecheck` 0 errors, `lint` 0 errors, `test` 16/16 passed, `build` passed.

## Phase 4 Done
- Built Women & Solo Safety (`/safety`): states websites cannot track location in the background, never labels areas safe/unsafe without sourced data, explicit user-pressed one-time location share, quick 112/181 dial buttons, and local trusted contacts.
- Built Menu Lens (`/food/menu` + `POST /api/translate` + `src/lib/providers/translation.ts`): clearly labelled demo dictionary fallback, dish explanations, veg/Jain/halal/spice/allergen notes, restaurant-confirmation reminder, menu photos kept strictly client-side (never uploaded or stored).
- Built Offline Phrase Cards (`/language`): English/Marathi/Hindi cards marked for human review, large "Show to a local" display dialog, cached offline via `public/sw.js`.
- Verified: `typecheck` 0 errors, `lint` 0 errors, `test` 14/14 passed, `build` passed.

## Phase 3 Done
- Added `supabase/migrations/0002_phase3_essentials.sql` (`external_ids`, `media`, `import_runs` with RLS).
- Built Doctor Finder (`/doctors`), WiFi Finder (`/wifi`), Charging Points (`/charging`), and offline-ready Helplines (`/helplines`).
- Built admin EXIF/GPS-stripping image upload handler (`POST /api/admin/upload`) using `sharp` (JPEG/PNG/WebP, max 5 MB, strips EXIF/IPTC/XMP/GPS).
- Built OpenStreetMap Pune Overpass importer (`scripts/import/import-osm-pune.mjs` + `.d.mts` types) from real saved Overpass sample: idempotent (run 1: 10 added / 2 rejected; run 2: 0 added / 10 duplicates), excludes EV `amenity=charging_station`, leaves ramp/lift/door_width `unknown` when only `wheelchair=yes`, never auto-verifies facts.
- Added `data.gov.in` hospital importer placeholder (`scripts/import/import-datagov-hospitals.mjs`) without inventing a resource ID.
- Built stale-fact job (`src/lib/jobs/stale-facts.ts`, `scripts/mark-stale-facts.mjs`): WiFi/charging 30d, doctors 90d, accessibility 180d.
- Added minimal Turbopack-safe offline Service Worker (`public/sw.js` + `ServiceWorkerRegister`) caching `/emergency`, `/helplines`, and `/language`.
- Verified: `typecheck` 0 errors, `lint` 0 errors, `test` 13/13 passed, `build` passed.

## Phase 2 Done
- Installed `animejs@4.5.0` (MIT) and `sharp@0.35.6` (Apache-2.0) after checking versions, exports, and licences.
- Built 5 state theme configs in `src/themes/` (`default.ts`, `maharashtra.ts`, `rajasthan.ts`, `kerala.ts`, `himachal.ts`), `TravelerlyThemeProvider` (CSS crossfade 400ms, `useSyncExternalStore` for `prefers-reduced-motion` and tab-hidden pause, animation off switch), and original SVG `StateThemeArt` (camel 26s, houseboat 28s, clouds 3 elements, snowfall 12 elements ≤20).
- Built 6-stop Home scroll journey (`src/features/home/home-journey-client.tsx`) using Anime.js v4 named imports (`animate`, `onScroll`, `svg.createDrawable`, `svg.createMotionPath`) with clean unmount `.revert()` and final still state under reduced motion / animations off.
- Added `MotionReveal` (`import { motion } from "motion/react"`): 12px rise + fade, 250ms, 60ms stagger, once only.
- Added Accessibility Explorer (`/accessibility`) filtering known accessibility facts including minimum `door_width_cm` and excluding `unknown` values.
- Downloaded and converted real Wikimedia Commons Pune photos via `sharp` to WebP with full attribution logged in `docs/CREDITS.md` (`public/images/aga-khan-palace.webp`, `public/images/shaniwar-wada.webp`).
- Saved raw Wikimedia Commons and Overpass API Pune samples in `docs/samples/`.
- Verified: `typecheck` 0 errors, `lint` 0 errors, `test` 9/9 passed, `build` passed, Playwright Phase 1 (3/3) & Phase 2 (5/5) passed (including 360/768/1440px zero overflow, reduced motion, unknown door width exclusion, save/remove persistence).

## Phase 1 Done
- Initialized Git repository and Next.js 16 (App Router, TypeScript strict) project with Tailwind v4, Radix Dialog/Slot, Lucide, Motion, Zod v4, MapLibre GL, `@supabase/supabase-js`, `@supabase/ssr`, Vitest, and Playwright.
- Added design tokens (`#6B1420`, `#E2B04A`, `#FBF1DC`, `#FFF8EA`, `#1F4D3A`, `#2B1A14`, `#F6D38B`, `#DDC08A`), Cormorant Garamond headings, Mukta body (16px+), 8pt spacing, 8px controls / 16px cards / full chips, and visible `:focus-visible` outlines.
- Built responsive Heritage App Shell:
  - Desktop (1024px+): 240px arched maroon sidebar with compass logo, grouped menu, gold active pill, palace line art, profile link, and top-right city selector/notifications/avatar.
  - Tablet (768–1023px): collapsed 72px icon sidebar, detail panel as bottom sheet.
  - Phone (<768px): bottom bar (`Home`, `Explore`, `My Trips`, `Emergency`, `More` drawer), list/map toggle, bottom sheet details, verified no horizontal overflow at 360px.
- Built repository architecture (`src/lib/db/interface.ts`) with:
  - `DemoRepository` (in-memory invented Pune seed data, `is_demo: true`, Demo mode banner, localhost-only admin access).
  - `SupabaseRepository` (separate browser/server/admin clients, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`, server-only `SUPABASE_SERVICE_ROLE_KEY`).
  - Future provider interfaces (`data.gov.in`, `Bhashini`, AI assistant) stubbed in `src/lib/providers/interfaces.ts`.
- Added SQL migration (`supabase/migrations/0001_initial_schema.sql`) with PostGIS, spatial GIST index, all 8 required tables, role-self-change protection trigger, strict RLS policies, `search_places` RPC, and atomic `review_report` RPC, plus `supabase/seed.sql`.
- Implemented Zod-validated API route handlers with `{"error":{"code","message"}}` envelopes and sliding-window rate limiting on `POST /api/reports`:
  - `GET /api/places`, `GET /api/places/:id`
  - `POST /api/reports`, `GET /api/me/reports`
  - `GET /api/admin/reports`, `PATCH /api/admin/reports/:id`
  - `GET /api/me/saved`, `PUT /api/me/saved/:placeId`, `DELETE /api/me/saved/:placeId`
  - `GET /auth/callback`, `POST /api/auth/signout`
- Built Phase 1 screens: `/`, `/explore` (3-column layout, OpenFreeMap Liberty map with graceful error fallback, keyboard pin list alternative, known-fact filters excluding `unknown`), `/places/[id]`, `/report`, `/admin`, `/emergency` (static tap-to-call 112/181/1363/139, no login/map/animation), `/login`, `/profile`, plus styled "Coming soon" pages for all remaining navigation routes.
- Added Vitest unit tests (`tests/unit/repository.test.ts`), Playwright E2E test (`tests/e2e/phase1.spec.ts`), `.env.example`, and beginner-friendly `README.md`.

## Demo only
- Seed data: 8 invented Pune places (`is_demo: true`) with mixed `verified`, `needs_verification`, and `unknown` facts, plus 1 sample pending report.
- Rate limiter uses in-memory storage (sufficient for single-node dev; replace with distributed store before multi-region production).
- Demo mode stores changes in server memory (`globalThis`) and allows `/admin` access on `localhost` only.
- Place card artwork uses original inline SVG illustrations instead of third-party stock photos.

## Not done (Planned for Phases 2–5)
- Phase 2: 6-stop Home scroll journey with moving vehicle, full SVG state themes (Rajasthan, Maharashtra, Kerala, Himachal Pradesh) with animation-off switch, dedicated accessibility explorer.
- Phase 3: Real Pune open data imports (`OpenStreetMap`, `data.gov.in` hospitals), doctors/WiFi/charging dedicated pages, offline service worker for `/emergency`.
- Phase 4: Trips, calendar, documents, insurance, food/menu translator (`Bhashini`), phrases, money tools, transport/flights.
- Phase 5: Reviews, companions (post legal review), citation-only AI assistant, account deletion endpoint, full security audit, production Vercel deployment.

## Decisions made
- No screenshot file was attached to the prompt; UI faithfully implements the exact specification from section 2 and `05_UI_UX_Specification.pdf`.
- Pinned `typescript` to `5.9.3` and `eslint` to `9.39.5` because `eslint-config-next@16.5.3` requires `typescript < 6.1.0`.
- Added `.nvmrc` (`22`) and `"engines": { "node": ">=22 <26" }` because Node `v26.7.0`'s bundled `npm@11.19.0` throws an upstream `minipass-sized` error.
- Used `src/app/[...slug]/page.tsx` with an explicit allowlist of the 23 planned routes to avoid duplicating 23 identical placeholder files.
- OpenFreeMap requires visible attribution (`OpenFreeMap © OpenMapTiles · Data © OpenStreetMap`) and provides no SLA; the map gracefully falls back to the list view and direct coordinate links.

## Setup needed
- To enable persistent database & auth, create a Supabase project, run `supabase/migrations/0001_initial_schema.sql` and `supabase/seed.sql`, copy `.env.example` to `.env.local`, fill in your Supabase keys, and promote your admin email via SQL.
- Live Supabase persistence and RLS permissions could **not** be executed in this environment because no Supabase project credentials were supplied; Demo mode and SQL schema syntax were reviewed carefully.

- Verified live render at `1440×900` and `360×740` with zero console errors after serving MapLibre GL v6 worker (`public/maplibre/maplibre-gl-worker.mjs` via `setWorkerUrl`).
- Fixed 360px mobile header wrap so the `Travelerly` wordmark never truncates.
- Passed: `npm run typecheck` (0 errors), `npm run lint` (0 errors, 0 warnings), `npm run test` (9/9 Vitest unit tests), `npm run build` (Next.js 16 Turbopack), and `npm run test:e2e` (3/3 Playwright tests).

## Known problems
- In-memory Demo mode resets when the server restarts (by design until Supabase keys are added).
- `npm` on the host machine's default Node `v26.7.0` fails inside `minipass-sized`; use `fnm use 22` / Node 22 LTS.
