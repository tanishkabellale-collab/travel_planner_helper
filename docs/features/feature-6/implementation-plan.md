# Feature #6 — Local Picks: Implementation Plan (Phases 2–6)

> **Status:** Planning Document Only (Phase 1 DB/Seed implemented & statically audited; awaiting remaining live Supabase SQL Editor checks before Phase 3 integration)  
> **Project:** Safar Go (Traveler Helper Platform)  
> **Registered Module:** `localpicks` (`src/features/localpicks/index.ts`) → `/features/localpicks`  
> **Specification Sources:** `Feature_6_Local_Picks_Research_Report.pdf` & `Local_Picks_Supabase_Package.zip`

---

## 1. Existing Implementation Summary

Feature #6 currently sits cleanly behind the Phase 0 module boundary without activating routes or modifying completed Features #1, #3, #4, and #5:

- **Feature Registry & Stub Boundary:**
  - `src/features/localpicks/index.ts` exports `localPicksFeature` (`slug: "localpicks"`, `number: 6`, `plannedRoute: "/features/localpicks"`, `status: "planned"`).
  - `src/features/localpicks/types.ts` defines the Phase 0 `LocalPickStub` boundary extending `ProvenanceMetadata`.
  - `src/features/registry.ts` and `src/lib/navigation.ts` automatically wire `LocalPicks` into the dashboard directory (`src/components/dashboard/ModuleGrid.tsx`) while keeping it disabled (`Coming Soon`) until Phase 5 activation.
- **Database Schema, RLS & Spatial Support (Migration 007):**
  - `supabase/migrations/202612250007_localpicks_schema_rls_and_postgis.sql` creates 11 `public.localpicks_*` tables (`localpicks_hosts`, `localpicks_host_verifications`, `localpicks_categories`, `localpicks_tags`, `localpicks_experiences`, `localpicks_experience_tags`, `localpicks_reviews`, `localpicks_crowd_observations`, `localpicks_user_preferences`, `localpicks_saved_experiences`, `localpicks_host_submissions`).
  - Role-based RLS + explicit `GRANT`s: `anon` is `SELECT`-only on the 8 public catalog tables (pending Experience #40 excluded) and has zero privileges on `localpicks_user_preferences`, `localpicks_saved_experiences`, and `localpicks_host_submissions`; `authenticated` DML is governed strictly by user-ownership, host-ownership, and admin JWT (`app_metadata.role = 'admin'`) policies; `localpicks_crowd_observations` `INSERT` enforces `is_published = true`, bounded `observed_at` (`[now() - 1 day, now() + 5 minutes]`), and `expires_at <= observed_at + 30 days`.
  - Sensitive-location enforcement: `chk_localpicks_sensitive_public_coords` requires `public_latitude IS NULL AND public_longitude IS NULL` when `sensitive = true`, while trigger-maintained `location_geog` (`geography(Point, 4326)`) + GiST index `idx_localpicks_experiences_geog` use generalized `area_centroid_*` coordinates. `public.get_nearby_localpicks_experiences` (`SECURITY INVOKER`, explicit `PUBLIC` execute revoked, `p_lat`/`p_lng` bounds checked in both PostGIS and clamped Haversine branches) returns `NULL` for `public_latitude`, `public_longitude`, and `distance_meters` whenever `sensitive = true`.
- **Repeatable Synthetic Seed (`supabase/seed_localpicks.sql`):**
  - Idempotent `ON CONFLICT ... DO UPDATE` upserts + `setval(...)` sequence sync across `10` hosts, `10` host verifications (Host #4 expired `2026-02-01T00:00:00Z`), `10` categories, `20` tags (`5` flagged `is_cultural = true`), `40` fictional experiences across 7 Pune-region areas (`39` approved, Experience #40 `pending`, Experience #5 `sensitive = true` with generalized Baner centroid `18.56, 73.78`), `200` experience-tag links, `100` synthetic reviews, `80` crowd observations (Experience #3 omitted for unknown crowd), `40` `'demo-traveller'` saved experiences, and `1` pending host submission (`id = 1`).
- **Static Verification & Database Docs:**
  - `src/features/localpicks/lib/localpicks-phase1-sql.test.ts` (`5 / 5` static assertions passing alongside `npm run lint` and `npm run typecheck`).
  - `supabase/README.md` documents Migration 007 and `seed_localpicks.sql`.
- **Shared Platform Foundations Reused:**
  - Design tokens (`src/app/globals.css`: `#FAFAFA` surface, `#FFFFFF` cards, `#111111` primary text, `#52525B` muted text, `#EA580C` Safar Go orange accent, `#E4E4E7` borders, `Manrope` + `JetBrains Mono`), `ApiResponse<T>` / `apiSuccess` / `apiError` (`src/lib/errors.ts`), Supabase browser/server clients (`src/lib/supabase/`), and shared UI primitives (`src/components/ui/`).

---

## 2. Outstanding Phase 1 Verification Dependencies

Live SQL Editor confirmation already passed for Migration 007 execution, seed execution, seed idempotency, and RLS-enabled flags. Before Phase 3 connects the live backend, complete the remaining manual Supabase verification checks:

1. **Anonymous (`anon`) role test:** Confirm `39` approved experiences visible, Experience #40 hidden, `0` sensitive public coordinate leaks, `SELECT` denied (`42501`) on all 3 private tables, and `INSERT`/`UPDATE`/`DELETE` denied (`42501`).
2. **Authenticated non-admin & cross-user isolation:** Verify non-admin users cannot approve submissions, verify hosts, mutate synthetic/demo records, or read/write another user's `localpicks_user_preferences` or `localpicks_saved_experiences` (verified both in SQL Editor rollback transaction and via real PostgREST sessions).
3. **Admin JWT access (`app_metadata.role = 'admin'`):** Verify an authenticated admin can read pending Experience #40 / Submission #1 and update submission status (`reviewed_by_user_id = auth.uid()`).
4. **Crowd observation spoofing controls:** Confirm hidden (`is_published = false`), future, stale, excess-expiry (`> 30 days`), and pending-experience observations fail RLS `WITH CHECK` while a valid control insert succeeds.
5. **Sensitive location privacy (Experience #5):** Confirm `public_latitude`, `public_longitude`, and `distance_meters` remain `NULL` in table selects and `get_nearby_localpicks_experiences`, and `chk_localpicks_sensitive_public_coords` blocks setting public coordinates when `sensitive = true`.
6. **Nearby RPC bounds & privilege check:** Confirm out-of-range/null/`NaN` coordinates return `0` rows without errors, `prosecdef = false`, and `PUBLIC` execute is revoked.
7. **PostGIS verification:** Confirm `postgis` extension state, `location_geog` population (`40 / 40`), GiST index presence, and `spatial_engine = 'postgis'` (or `'haversine_fallback'`).
8. **Optional CLI seed parity (Phase 3 convenience):** Optionally add `scripts/seed-localpicks.mjs` mirroring `seed-verified-care.mjs` / `seed-menulens.mjs` if CLI seeding is desired alongside `supabase/seed_localpicks.sql`.

---

## 3. Phase 2 — Domain Models & Deterministic Scoring Engine

**Goal:** Implement strongly typed domain models, deterministic hard filtering, 6-factor scoring with transparent breakdown and template explanations, and comprehensive unit tests — with zero database calls, zero UI, and zero AI dependencies.

### 3.1 Planned Files

- `src/features/localpicks/types.ts` (expand `LocalPickStub` cleanly while keeping backward compatibility)
- `src/features/localpicks/lib/localpicks-constants.ts` (demo clock `2026-12-25T12:00:00Z`, cultural tags, 6-factor weights, 30-day crowd TTL, 180-day verification freshness window, area centroids)
- `src/features/localpicks/lib/localpicks-validation.ts` (URL search-param parsing, filter sanitization, payload bounds validation for preferences/crowd/reviews/submissions)
- `src/features/localpicks/lib/localpicks-scoring.ts` (deterministic hard filters, verification/crowd freshness state evaluators, 6-factor scoring engine, template reason builder)
- `src/features/localpicks/lib/localpicks-scoring.test.ts` (Node `--test` unit test suite)

### 3.2 Domain Contracts & Deterministic Rules

1. **Hard Filters (applied strictly before scoring):**
   - Exclude any listing where `status !== "approved"` or `!isPublished`.
   - Exclude listings with `costInr > filters.maxBudgetInr` when `maxBudgetInr !== null`.
   - Exclude listings with `durationMin > filters.maxDurationMin` when `maxDurationMin !== null`.
   - When `filters.verifiedOnly === true`, exclude any listing whose computed verification state as of `asOf` is not `"verified"`.
   - Apply optional `area`, `categoryId`/`categorySlug`, `query` (title/area/tags text match), and radius filters (`distanceMeters <= radiusMeters`).
2. **State Evaluators (explicit `asOf` clock support):**
   - **Host Verification State:** `"verified"` only when `status === "approved" && verifiedAt <= asOf && expiresAt > asOf`; `"outdated"` when `status === "approved" && expiresAt <= asOf`; otherwise `"unverified"`. Never render an outdated/expired host as verified.
   - **Crowd Observation State:** Latest published observation with `observedAt <= asOf` and `expiresAt > asOf` (and `observedAt > asOf - 30 days`); otherwise `"unknown"` (`crowdLevel = null`).
3. **6-Factor Scoring (`0–100` each, `03_scoring.sql` & PDF Section 4 parity):**
   - **Authenticity (`25%`):** `clamp(0, 100, 15 * culturalTagCount + 40 * (localReviewCount / max(totalReviews, 1)) - (crowdLevel === "high" ? 15 : 0))` — explicitly marked as a prototype heuristic (`reviewerType` is self-reported unless verified; low-review-volume smoothing note shown when `totalReviews < 5`).
   - **Interest Match (`25%`):** `selectedTagIds.length === 0 ? 50 : 100 * (matchedTagCount / selectedTagIds.length)`.
   - **Crowd Preference (`15%`, omitted when `"unknown"`):** `100` exact match, `50` adjacent (`moderate` vs `low`/`high`), `0` opposite, `null` if crowd is `"unknown"`.
   - **Host Credibility (`15%`):** If `"verified"`, `70 + 20 * min(totalReviews, 10) / 10 + (verifiedAt > asOf - 180 days ? 10 : 0)`; otherwise `0`.
   - **Budget Match (`10%`):** If `maxBudgetInr === null || maxBudgetInr === 0`, `100`; otherwise `max(0, 100 - 50 * (costInr / maxBudgetInr))`.
   - **Distance (`10%`):** `max(0, 100 - 5 * distanceKm)` using public coordinates or generalized `areaCentroid*` internally for `sensitive = true`, while redacting `distanceKm`, `publicLatitude`, and `publicLongitude` (`null`) on sensitive output objects.
   - **Renormalization:** Divide weighted sum by `0.85` (`85`) when `crowdScore === null`, else `1.00` (`100`).
4. **Deterministic Explanations:**
   - Generate deterministic template reason strings (`Matches X of Y selected tags; crowd: <level|unknown>; <verification summary>`) plus structured factor breakdowns. No LLM/Gemini dependency.

### 3.3 Acceptance Criteria (Phase 2)

- Quiet cultural pick (`Exp #1`) ranks above high-crowd alternatives under `"low"` crowd preference; popularity penalty (`-15`) lowers `"high"` crowd authenticity.
- Unknown crowd (`Exp #3`) sets `crowdLevel = "unknown"`, `crowdScore = null`, `crowdRenormalized = true` (denominator `0.85`).
- Expired verification (`Host #4` / `Exp #4`) evaluates to `"outdated"` (`hostScore = 0`) and is excluded when `verifiedOnly = true`.
- Over-budget and over-duration listings are excluded by hard filters before ranking.
- Pending listings (`Exp #40`) are excluded; sensitive listings (`Exp #5`) always return `publicLatitude = null`, `publicLongitude = null`, and `distanceKm = null`.
- `npm run lint`, `npm run typecheck`, and all unit tests pass with `0` failures.

---

## 4. Phase 3 — Repository & API Architecture

**Goal:** Connect Phase 1 Supabase tables/RPC and Phase 2 deterministic scoring via `SECURITY INVOKER` server repositories and validated Next.js API routes.

### 4.1 Planned Files

- `src/features/localpicks/lib/localpicks-repository.ts` (server-side Supabase queries & mutations using `createSupabaseServerClient()`)
- `src/app/api/localpicks/route.ts` (`GET`: catalog metadata + filtered & ranked experiences)
- `src/app/api/localpicks/[id]/route.ts` (`GET`: full approved experience details, tags, reviews, valid crowd observation + expiry timestamp, sensitive-location privacy projection)
- `src/app/api/localpicks/preferences/route.ts` (`GET`, `PUT`: authenticated `localpicks_user_preferences` CRUD)
- `src/app/api/localpicks/saved/route.ts` (`GET`, `POST`, `DELETE`: authenticated `localpicks_saved_experiences` bookmarks)
- `src/app/api/localpicks/[id]/crowd/route.ts` (`POST`: authenticated non-demo crowd observation submission)
- `src/app/api/localpicks/[id]/reviews/route.ts` (`POST`, `DELETE`: authenticated self-reported review submission & own review removal)
- `src/app/api/localpicks/submissions/route.ts` (`GET`, `POST`: authenticated host pending submission flow)
- `src/app/api/localpicks/submissions/[id]/route.ts` (`PATCH`: admin-only `app_metadata.role === "admin"` review decision — approval of a submission does not auto-verify hosts or publish listings)
- `src/features/localpicks/lib/localpicks-phase3.test.ts` (repository error mapping, sensitive coordinate redaction, validation & role guard unit tests)

### 4.2 Architectural Rules

- **No Service Role Key Exposure:** Never import or expose `SUPABASE_SERVICE_ROLE_KEY` in client bundles or public API handlers; rely strictly on cookie-bound Supabase SSR sessions and Migration 007 RLS.
- **Database Unavailable = Explicit Error State:** Map missing tables, RLS errors, or Supabase config gaps cleanly via `src/lib/errors.ts` (`apiError`); never silently fall back to fake live data.
- **Privacy Defense in Depth:** Repository mappers explicitly strip/null `publicLatitude`, `publicLongitude`, and `distanceKm` when `sensitive === true` even beyond database checks.
- **API Contract Uniformity:** All routes return `ApiResponse<T>` with explicit `provenance: "simulated"` for demo dataset items and `"community-reported"` for live user submissions, plus `Cache-Control: no-store`.

### 4.3 Acceptance Criteria (Phase 3)

- `GET /api/localpicks` applies hard filters, spatial radius via `get_nearby_localpicks_experiences` when origin is supplied, and returns deterministic scores + provenance.
- Unauthenticated calls to `/api/localpicks/preferences`, `/saved`, `/crowd`, `/reviews`, and `/submissions` return `401 Unauthorized`.
- Non-admin calls to `PATCH /api/localpicks/submissions/[id]` return `403 Forbidden`.
- Sensitive `Exp #5` never exposes exact coordinates or distance in `/api/localpicks` or `/api/localpicks/[id]` JSON payloads; pending `Exp #40` returns `404` publicly.

---

## 5. Phase 4 — UI, Map & User Workflows

**Goal:** Build a responsive, accessible, Safar Go-styled Local Picks experience under `/features/localpicks`.

### 5.1 Planned Files

- `src/app/features/localpicks/page.tsx` (App Router server shell + metadata + `LocalPicksExplorer`)
- `src/features/localpicks/components/LocalPicksExplorer.tsx` (URL-first state via `URLSearchParams`, `AbortController` fetch cancellation, Error Boundary isolation, desktop map/list split + mobile List/Map toggle)
- `src/features/localpicks/components/LocalPicksFilters.tsx` (area selector, cultural/interest tag chips, per-person budget slider/input, max duration selector, crowd preference toggle, verified-only checkbox, demo clock/reset indicator)
- `src/features/localpicks/components/LocalPicksCard.tsx` (category, neighborhood, per-person `INR` cost + `costIncludes`, duration, crowd pill with observation timestamp/expiry or `"Crowd: Unknown"`, verification badge distinguishing `"Verified (Demo)"` vs `"Outdated"` vs `"Unverified"`, capacity & off-peak note, Save toggle, `"Synthetic Data"` provenance badge)
- `src/features/localpicks/components/LocalPicksScoreBreakdown.tsx` (6-factor score bars with weights, `0.85` renormalization notice when crowd is unknown, deterministic reason text, heuristic disclaimer)
- `src/features/localpicks/components/LocalPicksDetailModal.tsx` (or `/features/localpicks/[id]/page.tsx` — focus-trapped Escape-closable view with public meeting guidance, sustainability/off-peak details, reviews breakdown showing self-reported local vs visitor counts, live crowd observation form, and trusted-contact sharing link/placeholder when applicable)
- `src/features/localpicks/components/LocalPicksMapCanvas.tsx` + `LocalPicksLeafletMap.tsx` (`dynamic(..., { ssr: false })`, Leaflet + OpenStreetMap tiles with required OSM attribution; pin markers for public meeting points; generalized area `L.circle` around `areaCentroid*` for `sensitive = true` listings with `"Approximate area only"` label)
- `src/features/localpicks/components/LocalPicksSafetyBanner.tsx` (synthetic demo notice, prototype-heuristic scoring disclaimer, and public-meeting safety reminder)
- `src/features/localpicks/components/LocalPicksHostPanel.tsx` (authenticated host submission modal + admin review queue view gated by admin role)

### 5.2 Design & UX Standards

- **Safar Go Palette & Grid:** `#EA580C` accent, `#111111` primary ink, `#FAFAFA` surface, `#FFFFFF` elevated cards, `#E4E4E7` hairline borders, `Manrope` headings/body, `JetBrains Mono` (`tabular-nums`) for scores/INR costs/timestamps; strict 8pt spacing (`4, 8, 12, 16, 24, 32, 48px`).
- **Complete State Spectrum:** Layout-preserving pulsing skeletons during fetches, illustrative empty results state with "Reset filters" primary action, inline retry error banner on failure, `min-w-0` / `truncate` / `line-clamp` overflow protection, semantic `<button>`/`<a>`, `:focus-visible` outlines, Escape-closable dialogs, `Cmd/Ctrl + Enter` form submit.
- **URL-First State:** Synchronize `area`, `category`, `tags`, `maxBudget`, `maxDuration`, `crowd`, `verifiedOnly`, `lat`, `lng`, `radius`, and `view` (`list` | `map`) in URL query parameters.

### 5.3 Acceptance Criteria (Phase 4)

- Selecting Pune + `craft`/`heritage` tags + budget/time limit + `"low"` crowd updates URL, map, ranked cards, score breakdown, and deterministic reason.
- Changing crowd preference re-ranks results; `Exp #3` clearly displays `"Crowd: Unknown"` and `0.85` weight renormalization; `Exp #4` displays `"Outdated"` verification; `Exp #5` renders an area circle without a pinpoint marker or exact distance.
- Authenticated travelers can save/unsave picks and persist preferences; unauthenticated clicks prompt sign-in (`/login?redirect=/features/localpicks`) cleanly.
- Mobile (`375px`) and desktop (`1440px`) render with zero horizontal scroll and zero console errors.

---

## 6. Phase 5 — Activation & Acceptance Testing

**Goal:** Activate Feature #6 in Safar Go navigation/dashboard and execute full automated + visual browser verification.

### 6.1 Tasks

1. Update `src/features/localpicks/index.ts` to `status: "active"` and verify `src/components/dashboard/ModuleGrid.tsx` subtitle, `SiteHeader.tsx`, and `MobileBottomNav.tsx` highlight `/features/localpicks` cleanly.
2. Verify zero regressions across Features #1 (`/connectivity`), #3 (`/features/powermap`), #4 (`/features/verified-care`), and #5 (`/features/menulens`).
3. Execute full automated verification suite:
   - `npm run lint` (`biome check .`)
   - `npm run typecheck` (`tsc --noEmit`)
   - All `node --test` unit test suites (`care-logic`, `menulens`, `localpicks-phase1-sql`, `localpicks-scoring`, `localpicks-phase3`)
   - `npm run build` (`next build`)
4. Execute `visual-browser-uat` against `http://localhost:3000/features/localpicks` at `375px` and `1440px` viewports checking console errors, horizontal overflow, focus rings, Leaflet rendering, and interactive filter/save/detail flows.
5. Perform adversarial pre-commit diff review (CodeRabbit checklist: null/edge cases, race conditions, event listener/map cleanup, XSS/JSONB validation, RLS alignment, secret scan).

### 6.2 Acceptance Criteria (Phase 5)

- `lint`, `typecheck`, unit tests, and `next build` all exit `0`.
- Visual Browser UAT passes at `375px` and `1440px` with `0` console errors and `0` layout blowouts.
- All 9 acceptance tests from `Feature_6_Local_Picks_Research_Report.pdf` Section 9 pass end-to-end.

---

## 7. Phase 6 — Documentation & Release Checklist

**Goal:** Bring project documentation in sync with implemented behavior and commit/push cleanly after user approval.

### 7.1 Tasks

1. Update `README.md`: Feature #6 setup, Migration 007 + `seed_localpicks.sql`, UI/API routes, scoring weights & heuristic caveats, sensitive-location policy, and Roadmap status (`Complete`).
2. Update `docs/features.md`: change `LocalPicks (Feature #6)` status from `Planned` to `Implemented (Synthetic Demo Data)`, documenting tables, privacy controls, and limitations.
3. Verify `supabase/README.md` matches all SQL scripts and verification commands.
4. Release checklist before commit/push:
   - Confirm working inside synced repository (`travel_planner_helper/travel_planner_helper`).
   - Confirm `.env.local` and secrets are untracked and excluded (`git status --ignored`).
   - Confirm Migrations `001–006` are unmodified.
   - Re-run `npm run lint`, `npm run typecheck`, all unit tests, and `npm run build`.
   - Stage only intended Feature #6 files and docs, commit with user approval (e.g., `feat: implement Local Picks discovery and ranking`), and push without force push.

---

## 8. Phase Dependencies & Gate Summary

| Phase       | Depends On                           | Key Deliverable                                                              | Exit Gate                                                                    |
| ----------- | ------------------------------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **Phase 1** | Migrations `001–006`                 | Migration 007, `seed_localpicks.sql`, `localpicks-phase1-sql.test.ts`        | Static tests pass + all 11 manual Supabase SQL checks pass                   |
| **Phase 2** | Phase 1 schema contract              | Domain types + deterministic 6-factor scoring engine + unit tests            | `lint`, `typecheck`, and all scoring acceptance tests pass                   |
| **Phase 3** | Phase 1 DB verified + Phase 2 engine | Supabase repository + `/api/localpicks/*` routes + integration tests         | `lint`, `typecheck`, API validation, auth/role guards & redaction pass       |
| **Phase 4** | Phase 3 APIs                         | `/features/localpicks` UI, Leaflet map, URL state, auth/host/admin flows     | All 6 demo scenarios & states (loading/empty/error) work end-to-end          |
| **Phase 5** | Phase 4 complete                     | Registry activation (`status: "active"`), regression & browser UAT           | `lint`, `typecheck`, unit tests, `next build`, and `375px`/`1440px` UAT pass |
| **Phase 6** | Phase 5 verified                     | Updated `README.md`, `docs/features.md`, `supabase/README.md` & clean commit | Clean diff, no secrets, final checks green, pushed to `origin/main`          |
