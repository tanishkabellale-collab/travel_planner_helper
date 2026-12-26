# Travelerly Project Audit

**Audit date:** 26 December 2026  
**Mode:** Inspection only (no code, data, schema, or deployment changes made).  
**Branch / HEAD:** `main` @ `ba41c83`  
**Verification environment:** Windows NT 10.0.26200, Node `v22.24.0` via `fnm` (system default Node `v26.7.0` / `npm@11.19.0` crashes inside `minipass-sized`), live dev server running at `http://127.0.0.1:3000`.

---

## 1. Summary

### What works today (verified)
- All quality checks pass cleanly: `typecheck` exit `0`, `lint` exit `0`, `vitest run` `21/21` passed (`5` files), `next build` (Next.js `16.5.3` Turbopack) exit `0`, `npm audit --omit=dev` & full `npm audit` report `0` vulnerabilities, and Playwright E2E `12/12` passed (`3` spec files).
- Core Demo-mode workflows work end-to-end: search, known-fact filtering (excluding `unknown`), Live MapLibre GL OpenFreeMap rendering with attribution & fallback overlay, report submission (keeping verified fact unchanged while pending), localhost admin approval updating the fact + audit log, save/remove place reflected in `/profile`, state theme switching (5 themes), Anime.js v4 6-stop Home scroll journey, reduced motion / animation-off switch, citation-only Assistant (112 emergency redirect + injection refusal + unknown fallback), and Companions feature flag OFF returning `404` on both `/companions` and `/api/companions`.

### Five biggest problems
1. **No live database or auth verified (`NOT VERIFIED`):** `.env.local` and `.env` do not exist; zero Supabase keys are set. Every persistent flow (`SupabaseRepository`, RLS policies, `profiles_prevent_role_change` trigger, `review_report` RPC, email login, account deletion) is unverified against a real Postgres/PostGIS instance.
2. **`/trips` loses created trips on page reload (BROKEN UX):** `src/app/trips/page.tsx:6` hardcodes `initialTrips={[]}`. Live probe confirmed `POST /api/trips` returned `201` and `GET /api/trips` returned `count: 1`, yet reloading `/trips` showed `TRIP_VISIBLE_AFTER_RELOAD: 0`.
3. **Offline `/emergency` fails after a single visit (BROKEN):** Live Playwright check visited `http://127.0.0.1:3000/emergency`, waited 1.5s (`SW_BEFORE_OFFLINE: {"supported":true,"regCount":1,"cacheKeys":["travelerly-offline-v1"],"hasController":false}`), switched offline, and reloaded `/emergency` — result: `FAILED: page.goto: net::ERR_INTERNET_DISCONNECTED`. The Service Worker registered and created a cache, but did not control the page immediately on first visit.
4. **Trips & Cases APIs ignore Supabase completely:** `src/app/api/trips/route.ts` and `src/app/api/cases/route.ts` read/write module-level `globalThis` arrays even when Supabase keys are configured. They are **never** wired to Postgres `trips` or `cases` tables.
5. **Missing real imported data & missing raster assets:** `scripts/import/cache/osm-pune-normalized.json` holds `10` real OSM records, **none** of which are loaded into the app UI (`/explore`, `/doctors`, `/wifi`, `/charging`, `/accessibility` still serve only the `8` invented demo places). Also `public/images/` contains only `2` WebP landmark photos (`aga-khan-palace.webp`, `shaniwar-wada.webp`), not theme hero images, per-type placeholders, or empty-state raster images.

### Claims in earlier reports that were overstated
- **Offline emergency ready after one visit:** Claimed in Phase 3/7 notes, **disproved** by live offline Playwright test (`hasController: false`, `ERR_INTERNET_DISCONNECTED`).
- **Admin place editor & upload storage:** Earlier Phase 3 requirements listed a place editor and photo upload. No `PATCH /api/admin/places/[id]` route exists (`src/app/api/admin/` contains only `reports/`, `reports/[id]/`, `upload/`). `POST /api/admin/upload` sanitizes with `sharp` and returns JSON metadata with `storageMode: "demo_preview_only"` without storing the file or inserting into `media`.
- **Supabase-ready Trips & Cases:** SQL migration `0003_phase5_trips_cases.sql` exists, but the route handlers (`src/app/api/trips/route.ts`, `src/app/api/cases/route.ts`) are hardcoded to in-memory `globalThis` arrays.
- **`docs/CREDITS.md` link on Home:** `src/features/home/home-journey-client.tsx:346` renders the link text `docs/CREDITS.md` pointing to `href="/explore"` instead of a real credits page or file.
- **OSM sample coverage:** `overpass-pune-sample.json` (`12` raw → `10` normalized) contains **0** `doctor`/`hospital` records and **0** `device_charging_station` records (only `wifi` and `access`).
- **Design screenshot fidelity:** No screenshot was attached in the prompt; visual parity with the team's screenshot is `NOT VERIFIED`.
- **Performance `<2.5s` on mid-range phone & full WCAG 2.2 AA audit:** Neither Lighthouse nor axe-core nor real throttled mobile profiling was run (`NOT VERIFIED`).

---

## 2. Setup

### Stack & pinned versions (`package.json`)
- **Runtime:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, React DOM `19.3.1`, TypeScript `5.9.3` (`strict: true`, `noUncheckedIndexedAccess: true`).
- **UI & Styling:** Tailwind CSS `4.3.5`, `@tailwindcss/postcss` `4.3.5`, `@radix-ui/react-dialog` `1.3.7`, `@radix-ui/react-slot` `1.5.5`, `class-variance-authority` `0.7.1`, `clsx` `2.1.1`, `tailwind-merge` `3.7.3`, `lucide-react` `1.96.0`.
- **Motion:** `motion` `15.0.3`, `animejs` `4.5.0`.
- **Maps & Images:** `maplibre-gl` `6.23.1`, `sharp` `0.35.6`.
- **Data & Validation:** `@supabase/supabase-js` `2.121.0`, `@supabase/ssr` `0.12.7`, `zod` `4.6.7`.
- **Testing & Lint:** `vitest` `5.1.2`, `@playwright/test` `1.66.1`, `@testing-library/react` `16.3.3`, `@testing-library/jest-dom` `8.0.0`, `jsdom` `31.3.0`, `@vitejs/plugin-react` `6.4.0`, `eslint` `9.39.5`, `eslint-config-next` `16.5.3`.

### Folder tree (excluding `node_modules`, `.next`, `.git`, `playwright-report`, `test-results`)
```
.env.example, .gitignore, .nvmrc, AGENTS.md (untracked, generated by next dev)
eslint.config.mjs, next-env.d.ts, next.config.ts, package-lock.json, package.json
playwright.config.ts, postcss.config.mjs, PROGRESS.md, README.md, tsconfig.json, tsconfig.tsbuildinfo, vitest.config.mts
01_Project_Briefing.pdf .. 06_Build_Plan_and_Workflow.pdf, Traveler Helper Platform - Problem Statement Report.pdf
docs/
  CREDITS.md, DEPLOYMENT.md, PROGRESS.md, SECURITY_REVIEW.md
  samples/ (overpass-pune-sample.json, wikimedia-aga-khan-palace.json, wikimedia-shaniwar-wada.json)
public/
  sw.js
  images/ (aga-khan-palace.webp, shaniwar-wada.webp)
  maplibre/ (maplibre-gl-worker.mjs)
scripts/
  mark-stale-facts.mjs
  import/ (import-datagov-hospitals.mjs, import-osm-pune.d.mts, import-osm-pune.mjs, cache/osm-pune-normalized.json)
src/
  app/
    globals.css, layout.tsx, not-found.tsx, page.tsx, [...slug]/page.tsx
    accessibility/, admin/, assistant/, auth/callback/, charging/, companions/, doctors/, emergency/,
    explore/ (page.tsx, crowds/, local-picks/), feedback/, food/menu/, helplines/, language/, login/,
    money/ (fair-prices/, fees/, trip-cost/), places/[id]/, privacy/, profile/, report/, reviews/,
    safety/, transport/ (page.tsx, flights/), trips/ (page.tsx, calendar/, documents/, insurance/), wifi/
    api/ (admin/reports/, admin/reports/[id]/, admin/upload/, assistant/, auth/signout/, cases/, companions/,
          me/, me/export/, me/reports/, me/saved/, me/saved/[placeId]/, places/, places/[id]/, reports/, translate/, trips/)
  components/ (ui/button.tsx, ui/dialog.tsx, app-shell.tsx, coming-soon-page.tsx, error-boundary.tsx,
               heritage-art.tsx, motion-card.tsx, nav-icon.tsx, state-panels.tsx, state-theme-art.tsx,
               status-badge.tsx, sw-register.tsx, theme-provider.tsx)
  features/ (accessibility/, admin/, assistant/, auth/, community/, doctors/, food/, home/, language/,
             money/, places/, safety/, trips/)
  lib/ (auth/session.ts, db/{demo-repository,env,interface,repository,seed-data,supabase-admin,supabase-browser,supabase-repository,supabase-server}.ts,
        i18n/{en,hi,mr}.json, jobs/stale-facts.ts, money/calculator.ts,
        providers/{assistant,interfaces,translation}.ts, constants.ts, feature-flags.ts, navigation.ts, rate-limit.ts, types.ts, utils.ts, validation.ts)
  themes/ (default.ts, himachal.ts, index.ts, kerala.ts, maharashtra.ts, rajasthan.ts, types.ts)
supabase/ (seed.sql, migrations/{0001_initial_schema,0002_phase3_essentials,0003_phase5_trips_cases}.sql)
tests/
  e2e/ (phase1.spec.ts, phase2.spec.ts, phase3to7.spec.ts)
  unit/ (repository.test.ts, phase3.test.ts, phase4.test.ts, phase5.test.ts, phase6.test.ts)
```

### Environment variable names (`.env.local` exists: `False`, `.env` exists: `False`)
| Variable name | Set in current process? |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | NOT SET |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | NOT SET |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | NOT SET |
| `SUPABASE_SERVICE_ROLE_KEY` | NOT SET |
| `DATA_GOV_API_KEY` | NOT SET |
| `DATA_GOV_HOSPITAL_RESOURCE_ID` | NOT SET |
| `TRANSLATE_API_KEY` | NOT SET |
| `AI_API_KEY` | NOT SET |
| `ENABLE_COMPANIONS` | NOT SET (defaults to OFF) |

### Fresh clone steps
1. Ensure Node.js `22.x` LTS (see `.nvmrc`; avoid Node `26.7.0` / `npm@11.19.0` due to upstream `minipass-sized` crash).
2. Run `npm install`.
3. Run `npm run dev` (starts immediately in Demo mode with zero keys).
4. Optional for persistent mode: copy `.env.example` to `.env.local`, fill Supabase keys, apply `supabase/migrations/0001`, `0002`, `0003` in order (and optionally `seed.sql` on dev only).

---

## 3. Checks (real outputs from this audit)

| Check | Command | Result |
| --- | --- | --- |
| Type check | `fnm exec --using=v22.24.0 npm.cmd run typecheck` | Exit `0` (`tsc --noEmit`, 0 errors) |
| Lint | `fnm exec --using=v22.24.0 npm.cmd run lint` | Exit `0` (`eslint`, 0 errors, 0 warnings) |
| Unit tests | `fnm exec --using=v22.24.0 npm.cmd run test` | Exit `0` — **5 files passed, 21 tests passed** (`repository`: 9, `phase3`: 4, `phase4`: 1, `phase5`: 2, `phase6`: 5) |
| Production build | `fnm exec --using=v22.24.0 npm.cmd run build` | Exit `0` — Next.js `16.5.3` Turbopack compiled, TypeScript passed, 38 dynamic routes collected |
| E2E tests | `playwright test --config=playwright.config.ts` (with `PLAYWRIGHT_CHROME_PATH` pointing to cached `chromium_headless_shell-1248`) | Exit `0` — **12/12 passed** in `1.1m` (`phase1`: 3, `phase2`: 5, `phase3to7`: 4) |
| Dependency audit | `npm.cmd audit --omit=dev` and full `npm.cmd audit --json` | Exit `0` — `{"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0}` |

### Skipped or missing tests
- **No Supabase RLS / SQL migration / role-escalation tests** (no database connection configured).
- **No API rate-limit E2E test** (unit tested in `repository.test.ts`, not via HTTP).
- **No `POST /api/admin/upload` EXIF-stripping automated test** (no fixture image test).
- **No offline Service Worker Playwright assertion** (our manual probe caught the failure above).
- **No `/trips` create → reload persistence E2E test** (our manual probe caught `initialTrips={[]}`).
- **No keyboard-only tab/focus E2E test, contrast audit, axe-core scan, or Lighthouse / Core Web Vitals test.**

---

## 4. Features & Routes Status

| Route / Feature | Status | Evidence |
| --- | --- | --- |
| `/` Home 6-stop scroll journey + themes | WORKING | `src/features/home/home-journey-client.tsx`; Anime.js v4 `createDrawable`/`createMotionPath`/`onScroll`; Playwright `phase2.spec.ts` passed (note line 346 `docs/CREDITS.md` links to `/explore`) |
| State themes (`default`, `maharashtra`, `rajasthan`, `kerala`, `himachal`) | WORKING | `src/themes/*.ts`, `src/components/theme-provider.tsx`, `src/components/state-theme-art.tsx` |
| `/explore` Search, filter, sort, MapLibre map, detail | DEMO ONLY | 8 invented Pune places from `src/lib/db/seed-data.ts`; real MapLibre OpenFreeMap tiles verified in Phase 1; Playwright passed |
| `/places/[id]` Full place detail page | DEMO ONLY | `src/app/places/[id]/page.tsx` renders demo seed facts |
| `/accessibility` Accessibility Explorer | DEMO ONLY | `src/features/accessibility/accessibility-explorer-client.tsx`; excludes unknown door widths; Playwright passed |
| `/report` Standalone report form | DEMO ONLY | `src/app/report/page.tsx` → `POST /api/reports` in-memory demo store |
| `/admin` Verification queue + audit log | DEMO ONLY | Localhost-only in Demo mode; no place editor API (`PATCH /api/admin/places/[id]` missing) |
| Admin photo upload (`POST /api/admin/upload`) | PARTIAL | Validates & strips EXIF with `sharp`, returns `storageMode: "demo_preview_only"` without storing |
| `/emergency` Static tap-to-call (`112`/`181`/`1363`/`139`) | PARTIAL | Renders cleanly & calls work (`tel:` links); **offline reload after 1 visit FAILED** in live SW probe |
| `/helplines` Additional national lines | PARTIAL | Renders cleanly; offline SW controller issue applies |
| `/doctors` Doctor finder | DEMO ONLY | Filters 2 invented demo clinics; 0 real doctors imported |
| `/wifi` WiFi finder | DEMO ONLY | Lists 2 invented demo WiFi places; 0 real OSM records loaded in UI |
| `/charging` Device charging finder | DEMO ONLY | Lists 2 invented demo charging places; 0 real OSM records loaded in UI |
| `/login` Email sign-in | DEMO ONLY | `src/features/auth/login-client.tsx` shows Demo mode screen; Supabase Auth `NOT VERIFIED` |
| `/profile` Saved places & my reports | DEMO ONLY | Works in Demo mode; Playwright save/remove passed |
| `/safety` Women & solo safety + trusted contacts | DEMO ONLY | Explicit one-time share button, background limit notice; contacts stored only in `localStorage` |
| `/food/menu` Menu lens | DEMO ONLY | `POST /api/translate` uses `demo_dictionary`; photos stay browser-only (no OCR) |
| `/language` Phrase cards + Show-to-a-local | PARTIAL | Works online with draft MR/HI text marked for review; offline SW controller issue applies |
| `/money/trip-cost` Calculator | WORKING | Unit-tested `src/lib/money/calculator.ts` |
| `/money/fair-prices` Fair prices | PARTIAL | Honestly shows `Unknown` for unverified fares; no real RTO prices imported |
| `/money/fees` UPI/cards/forex | WORKING | Guidance only, cites `1930`; bank-specific fees stated `Unknown` |
| `/transport`, `/transport/flights` | PARTIAL | Static checklists only; live transit/flights `NOT BUILT` |
| `/trips` My Trips | BROKEN | `POST /api/trips` stores in `globalThis`, **but `src/app/trips/page.tsx:6` passes `initialTrips={[]}`** → reload shows 0 trips |
| `/trips/calendar` | PARTIAL | Links to `/trips`; no actual calendar view built |
| `/trips/documents` | PARTIAL | Checklist + `indianvisaonline.gov.in` link; private document upload `NOT BUILT` |
| `/trips/insurance` | WORKING | Static verification checklist (no quotes sold) |
| `/reviews` Reviews | DISABLED / EMPTY | Static honest empty state; no submission form or rating table |
| `/explore/local-picks`, `/explore/crowds` | DISABLED / EMPTY | Static explanation pages; no real host picks or estimates |
| `/feedback` Support case form | DEMO ONLY | Submits to in-memory `globalThis` `casesStore` (`src/app/api/cases/route.ts`) |
| `/assistant` Citation-only assistant | DEMO ONLY | Deterministic verified-fact engine; `AI_API_KEY` not connected |
| `/companions` & `/api/companions` | DISABLED | `ENABLE_COMPANIONS` OFF → hidden in nav, both return HTTP `404` |
| `/privacy` Privacy notice draft | WORKING | Draft text + link to `GET /api/me/export` |
| `DELETE /api/me` Account deletion | DEMO ONLY | Returns `{ deleted: false, mode: "demo" }`; Supabase delete path `NOT VERIFIED` |
| `scripts/import/import-osm-pune.mjs` | WORKING (CLI only) | Parsed real sample (`12` raw → `10` added, `2` rejected, `0` dupes on re-run); not connected to DB or UI |
| `scripts/import/import-datagov-hospitals.mjs` | NOT BUILT | Stub prints setup instructions (missing key & resource ID) |
| `scripts/mark-stale-facts.mjs` | PARTIAL | Logic unit-tested (`src/lib/jobs/stale-facts.ts`); CLI script is dry-run only |

---

## 5. Flows (verified live)

1. **Report → Approve → Updated value:** **PASSED** (`tests/e2e/phase1.spec.ts` + production build). Searched `Deccan Courtyard`, opened Report dialog from card, submitted `18 Mbps`, confirmed public value stayed `42 Mbps` while pending, navigated to `/admin`, clicked `Approve & verify`, returned to `/explore?q=Deccan%20Courtyard` and observed `18 Mbps` with `Verified` status.
2. **Sign in:** **DEMO ONLY.** `/login` renders heading `"Sign in (Demo Mode active)"` because no Supabase keys are set. Real Supabase Auth flow: `NOT VERIFIED`.
3. **Save place:** **PASSED** (Playwright `phase2.spec.ts` + live probe `SAVED_PUT_GET_DEL: 200 1 200`). Saved `Banyan Care Clinic (Demo)`, verified visible on `/profile`, removed it, confirmed toggle reverted.
4. **Create trip:** **BROKEN on reload.** Live probe: `POST /api/trips` → `201 created`, `GET /api/trips` → `200 count: 1`, reloading `/trips` in Playwright → `TRIP_VISIBLE_AFTER_RELOAD: 0` because `src/app/trips/page.tsx:6` passes `initialTrips={[]}`.
5. **Emergency offline:** **FAILED.** After visiting `/emergency` online and waiting 1.5s, `SW_BEFORE_OFFLINE` showed `regCount: 1`, `cacheKeys: ["travelerly-offline-v1"]`, `hasController: false`. Reloading offline threw `net::ERR_INTERNET_DISCONNECTED`.

---

## 6. Database

- **Migrations present (NOT applied to any live database — `NOT VERIFIED`):**
  - `supabase/migrations/0001_initial_schema.sql`: PostGIS, enums (`fact_status`, `user_role`, `report_status`), 8 tables (`profiles`, `sources`, `places` with GIST index, `facts`, `reports`, `verifications`, `saved_places`, `audit_log`), triggers (`handle_new_user`, `prevent_role_self_change`), RPCs (`is_admin`, `review_report`, `search_places`), RLS enabled on all 8 tables.
  - `supabase/migrations/0002_phase3_essentials.sql`: 3 tables (`external_ids`, `media`, `import_runs`) with RLS enabled.
  - `supabase/migrations/0003_phase5_trips_cases.sql`: 3 tables (`trips`, `trip_items`, `cases`) with owner-only RLS (admin updates cases).
- **Live row counts:** `NOT VERIFIED` (no Supabase instance connected).
- **Demo seed rows (`src/lib/db/seed-data.ts`):** `8` places (`is_demo: true`), `45` facts, `3` sources, `1` pending initial report. `0` real rows in runtime UI.
- **Note:** `supabase/seed.sql` seeds `6` demo places (vs `8` in `seed-data.ts`).

---

## 7. API Endpoints

| Endpoint | Who can call | Zod validated? | Rate limited? | Live tested? |
| --- | --- | --- | --- | --- |
| `GET /api/places` | Public | Yes (`placeQuerySchema`) | No | Yes (`200`, total `8`, demo) |
| `GET /api/places/[id]` | Public | Yes (`uuidParamSchema`) | No | Yes (bad UUID → `400 invalid_input`) |
| `POST /api/reports` | Signed-in (or demo user) | Yes (`createReportSchema`) | Yes (`8/min` in-memory) | Yes (bad body → `400`; happy path E2E) |
| `GET /api/me/reports` | Signed-in | N/A | No | Not directly probed |
| `GET /api/me/saved` | Signed-in | N/A | No | Yes (`200`) |
| `PUT/DELETE /api/me/saved/[placeId]` | Signed-in | Yes (`uuidParamSchema`) | No | Yes (`200` / `200`) |
| `GET /api/me/export` | Signed-in | N/A | No | Yes (`200`) |
| `DELETE /api/me` | Signed-in | N/A | No | Not directly probed |
| `GET /api/admin/reports` | Admin (demo: localhost) | N/A | No | Yes (`200` local) |
| `PATCH /api/admin/reports/[id]` | Admin (demo: localhost) | Yes (`reviewReportSchema`) | No | Yes (missing → `404`; approve E2E) |
| `POST /api/admin/upload` | Admin (demo: localhost) | MIME + ≤5 MB | No | Not live tested with image |
| `POST /api/translate` | Public | Yes (`translateBodySchema`) | No | Yes (`200 demo_dictionary`) |
| `POST /api/assistant` | Public | Yes (`bodySchema`) | Yes (`10/min` in-memory) | Yes (emergency + injection `200`) |
| `GET/POST /api/trips` | Signed-in | Yes (POST) | No | Yes (`201` / `200 count: 1`) |
| `GET/POST /api/cases` | Signed-in | Yes (POST) | No | Not directly probed |
| `GET/POST /api/companions` | Disabled (`ENABLE_COMPANIONS!=true`) | N/A | No | Yes (`404`) |
| `GET /auth/callback`, `POST /api/auth/signout` | Public / auth | N/A | No | `NOT VERIFIED` (no Supabase) |

---

## 8. Data

- **Demo seed (`src/lib/db/seed-data.ts`):** 8 invented Pune places (`is_demo: true`), 45 facts, 1 pending report. Zero external links.
- **Wikimedia Commons (`docs/samples/wikimedia-*.json`):** 2 real Pune landmark JSON responses saved.
- **OpenStreetMap Overpass (`docs/samples/overpass-pune-sample.json` → `scripts/import/cache/osm-pune-normalized.json`):** `12` raw elements → `10` normalized, `2` rejected (`vacant_or_disused: 1`, `missing_name_or_coords: 1`), `0` duplicates on re-run. **Not imported into UI or DB.**
- **5 sample OSM records (with real OSM source links):**
  1. Pune Junction (`wifi`) — `https://www.openstreetmap.org/node/343304315` (18.5288773, 73.8744146)
  2. E-Square Multiplex (`access`) — `https://www.openstreetmap.org/node/508047952` (18.5378515, 73.8355739)
  3. Magarpatta City Public School (`access`) — `https://www.openstreetmap.org/node/637780421` (18.511166, 73.928155)
  4. Tarkeshwar Shiva Temple (`wifi`, genuine OSM `internet_access=wlan`, `internet_access:fee=no`) — `https://www.openstreetmap.org/node/1416042242` (18.5458144, 73.88207)
  5. Reliance Smart Bazaar (`access`) — `https://www.openstreetmap.org/node/1884355789` (18.4991655, 73.821795)
- **`data.gov.in` hospitals:** Not fetched (`DATA_GOV_API_KEY` and resource ID missing).

---

## 9. Images & Assets

| File | Size | Source | Licence | Credit shown? |
| --- | --- | --- | --- | --- |
| `public/images/aga-khan-palace.webp` | 127,128 B | `File:Pune Palace.jpg` (Khushroo Cooper, Wikimedia Commons) | CC BY-SA 2.0 | Yes (`/` & `/accessibility` & `docs/CREDITS.md`) |
| `public/images/shaniwar-wada.webp` | 258,376 B | `File:Shaniwar Wada, Poone 01.jpg` (Pragya Sharan, Wikimedia Commons) | CC BY-SA 4.0 | Yes (`/` & `docs/CREDITS.md`) |
| `public/maplibre/maplibre-gl-worker.mjs` | 506,836 B | Copied from `node_modules/maplibre-gl@6.23.1` | BSD-3-Clause | OpenFreeMap/OSM credit shown on map |
| `public/sw.js` | 2,062 B | Original project code | Project-owned | N/A |

- **Missing raster images requested in spec:** No raster WebP/AVIF hero images per theme (4+default), no per-place-type raster placeholders, and no empty-state raster art (original inline SVGs are used instead in `src/components/heritage-art.tsx` and `src/components/state-theme-art.tsx`).

---

## 10. UI, Responsive, Accessibility & Animation

- **Differences from design screenshot:** `NOT VERIFIED` (no screenshot file was attached; visual design matches the written specification in prompt + `05_UI_UX_Specification.pdf`).
- **Breakpoints (verified via Playwright):** `360px`, `768px`, and `1440px` show **0 horizontal overflow** on `/`, `/explore`, `/accessibility`, and `/emergency`. Mobile header wordmark `"Travelerly"` fixed and readable at `360px`.
- **Minor UI issues noted:** `docs/CREDITS.md` link on `/` routes to `/explore` (`src/features/home/home-journey-client.tsx:346`). Duplicate `OpenFreeMap` credit text was removed in Phase 1; verified clean map rendering with 0 console errors.
- **Accessibility & performance:** Semantic HTML, `:focus-visible` outlines, 44px minimum target sizing, and reduced motion verified in Playwright. Full automated **WCAG 2.2 AA / axe-core audit** and **Lighthouse `<2.5s` mobile LCP test**: `NOT VERIFIED`.
- **Animation library usage:**
  - `animejs@4.5.0` (`animate`, `onScroll`, `svg.createDrawable`, `svg.createMotionPath`): `src/features/home/home-journey-client.tsx`.
  - `motion@15.0.3` (`motion.div`): `src/components/motion-card.tsx` (used in `/` and `/explore` and `/accessibility`).
  - CSS keyframe loops (camel 26s, boat 28s, clouds, snow ≤12 elements): `src/app/globals.css` + `src/components/state-theme-art.tsx`.

---

## 11. Security & Privacy

- **Secret scan (code + scripts + supabase + tests + docs):** **0 matches** found for JWTs, `sk-` keys, AWS keys, private keys, or hardcoded passwords.
- **Host header spoof risk (Demo Mode only):** `src/lib/auth/session.ts:10` reads `x-forwarded-host ?? host` for `isLocalRequest()`. Only affects Demo Mode (when Supabase is unconfigured), but if Demo Mode were ever exposed behind a proxy, a forged header could unlock `/admin`.
- **Admin route protection:** All `/api/admin/*` routes call `canAccessAdmin(user)` returning `403` when unauthorized.
- **Unprotected / missing rate limits:** Only `POST /api/reports` (`8/min`) and `POST /api/assistant` (`10/min`) have in-memory rate limits; `/api/translate`, `/api/trips`, `/api/cases`, `/api/admin/upload` have no rate limit.
- **Account deletion (`DELETE /api/me`):** Present in code using `createSupabaseAdminClient()`, returns Demo-mode notice when unconfigured; real cascade deletion `NOT VERIFIED`.
- **Upload security:** `POST /api/admin/upload` checks MIME (`jpeg/png/webp`), size `≤5 MB`, and strips EXIF/GPS via `sharp`.
- **HTTP headers:** `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy: camera=(), microphone=(), geolocation=(self)` configured in `next.config.ts`.

---

## 12. Invented, Placeholder, or Stub Content

- **Demo seed data:** 8 invented Pune places & 45 demo facts (`src/lib/db/seed-data.ts`), all marked `is_demo: true`.
- **Demo fallback dictionary:** `src/lib/providers/translation.ts` (`provider: "demo_dictionary"`, 7 dishes).
- **Stub provider interfaces:** `src/lib/providers/interfaces.ts` (`data.gov.in`, `Bhashini`, `AI Assistant` throw `"planned for Phase X"`).
- **Stub CLI scripts:** `scripts/import/import-datagov-hospitals.mjs` (exits without fetching), `scripts/mark-stale-facts.mjs` (dry-run only).
- **No-op / preview-only endpoints:** `POST /api/admin/upload` (`storageMode: "demo_preview_only"`), `src/app/api/trips/route.ts` & `src/app/api/cases/route.ts` (in-memory even in Supabase mode).
- **Dead allowlist entries:** `src/app/[...slug]/page.tsx` still lists `explore/local-picks`, `explore/crowds`, `reviews`, `companions`, `feedback`, `assistant` (shadowed by explicit App Router pages).
- **Hardcoded `initialTrips={[]}`:** `src/app/trips/page.tsx:6`.
- **Misleading link:** `src/features/home/home-journey-client.tsx:346` links `docs/CREDITS.md` text to `/explore`.
- **In-memory rate limiter:** `src/lib/rate-limit.ts:1` (`// ponytail:` comment noting upgrade path).

---

## 13. Git Status

- **Branch:** `main`
- **Commits (7 total):**
  1. `ba41c83` — `feat(phase7): add security headers, DPDP privacy/export/delete endpoints, i18n drafts, launch guides, and full E2E suite`
  2. `2e9fc1d` — `feat(phase6): add citation-only assistant, companions feature flag (OFF), reviews, local picks, crowds, and feedback`
  3. `c603b22` — `feat(phase5): add money tools, transport guides, private trips, visa/insurance checklists, and cases API`
  4. `516410d` — `feat(phase4): add safety page, menu lens with demo dictionary fallback, and offline phrase cards`
  5. `63defbb` — `feat(phase3): add doctors, wifi, charging, helplines, EXIF-stripping upload, OSM importer, stale-fact job, and offline SW`
  6. `df0de8d` — `feat(phase2): add Home scroll journey (Anime.js v4), 5 state themes, Accessibility Explorer, and credited Wikimedia landmarks`
  7. `1688e36` — `feat: build Travelerly Phase 1 foundation, explore, map, reports, admin, emergency, and Supabase schema`
- **Uncommitted / untracked files:**
  - `01_Project_Briefing.pdf` .. `06_Build_Plan_and_Workflow.pdf`
  - `Traveler Helper Platform - Problem Statement Report.pdf`
  - `AGENTS.md` (auto-created by `next dev`)
  - *(This audit adds `docs/AUDIT.md`.)*

---

## 14. Open Items (ordered by severity)

### Blocker (before public launch)
1. Provision `travelerly-dev` & `travelerly-prod` Supabase projects, apply migrations `0001`–`0003`, test live RLS on every table (incl. blocking role self-change and cross-user trip/case reads), and verify `DELETE /api/me`.
2. Fix `/emergency` offline Service Worker activation/caching so a single visit truly loads `/emergency`, `/helplines`, and `/language` while offline (and add a Playwright offline assertion).
3. Wire `src/app/api/trips/route.ts` and `src/app/api/cases/route.ts` to Postgres when Supabase is configured, and fix `src/app/trips/page.tsx:6` so created trips appear after page reload.
4. Do not run Demo Mode on a public host without tightening `isLocalRequest()` (don't trust `x-forwarded-host`).
5. Replace in-memory `src/lib/rate-limit.ts` with a distributed store (e.g., Upstash/Redis) for multi-instance hosting, and add rate limits to `/api/translate`, `/api/trips`, `/api/cases`, `/api/admin/upload`.

### Important
6. Import verified real Pune data (OSM + field-checked doctors/access/WiFi/charging) into the database so the UI is not limited to 8 demo places; obtain `data.gov.in` hospital resource ID and key if desired.
7. Wire `POST /api/admin/upload` to Supabase Storage + `media` table and build the missing admin place editor (`PATCH /api/admin/places/[id]`).
8. Reconcile `supabase/seed.sql` (6 places) with `src/lib/db/seed-data.ts` (8 places).
9. Have native speakers review `src/lib/i18n/hi.json`, `src/lib/i18n/mr.json`, and `/language`, and have legal counsel review `/privacy` and Companion Matching before enabling `ENABLE_COMPANIONS`.
10. Run automated WCAG 2.2 AA audit (axe-core), keyboard-only E2E pass, and Lighthouse mobile `<2.5s` check against the deployed preview.

### Minor
11. Fix `docs/CREDITS.md` link on `/` (`src/features/home/home-journey-client.tsx:346`) so it points to a real credits route instead of `/explore`.
12. Remove shadowed dead entries in `src/app/[...slug]/page.tsx`.
13. Add theme hero/placeholder/empty-state WebP images if raster artwork is preferred over the current inline SVGs.
14. Fix or ignore untracked `AGENTS.md` (created by `next dev`) per team convention.
15. Add unit/E2E tests for `POST /api/admin/upload` EXIF stripping and HTTP `429` rate limiting.
