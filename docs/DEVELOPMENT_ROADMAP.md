# Safar Go — Master Phased Implementation Roadmap

> **Status:** Planning Roadmap Only (Do Not Begin Phase 1 Without Owner Approval)  
> **Sequencing Mandate:** Preserve all 5 implemented modules (`#1`, `#3`, `#4`, `#5`, `#6`) while upgrading the shared Safar Go shell cleanly phase by phase.

---

## Phase Dependencies Overview

```mermaid
flowchart LR
  P1["Phase 1: State Theme Foundation (Maharashtra Default)"] --> P2["Phase 2: Shared 20-Feature Navigation & Shell"]
  P2 --> P3["Phase 3: Homepage, Hero, India Map & 6-State Selector"]
  P3 --> P4["Phase 4: Coming Soon Previews (Features #2, #7–#20) & Trust Score"]
  P4 --> P5["Phase 5: Help Now Global Problem-Triage Flow"]
  P5 --> P6["Phase 6: My Trip Workspace & Post-Trip Homepage Mode"]
```

---

## Phase 1 — State Theme Foundation (Recommended First Implementation Task)

### Scope

- Introduce `[data-state="..."]` semantic CSS state tokens in `src/app/globals.css` covering the 6 approved states while preserving existing `surface`, `text-primary`, `border-subtle`, and `navy-brand` contrast invariants.
- Default cleanly to **`maharashtra`** (saffron, earthy brown, cream, muted forest green, subtle Warli motif) — never Rajasthan.
- Create a lightweight shared state-theme context/provider + URL parameter (`?state=maharashtra`, persisted safely) and `docs/`-verified token definitions.
- Update tagline tokens cleanly if owner approves `"Your verified local travel companion."` + `"Plan smarter. Travel safer. Explore locally."`.

### Dependencies

- Owner confirmation of exact WCAG-AA hex palettes for all 6 states.
- Decision on whether Feature #1–#6 pages inherit active state accents or maintain default orange accents.

### Acceptance Criteria

- Switching `data-state` among all 6 states updates `--state-accent` / motif tokens cleanly without breaking contrast or altering shared 80–85% shell geometry.
- Initial SSR load without `?state=` renders **Maharashtra**.
- All 5 existing routes (`/connectivity`, `/features/powermap`, `/features/verified-care`, `/features/menulens`, `/features/localpicks`) pass visual inspection, `npm run lint`, `npm run typecheck`, all existing unit tests, and `npm run build` with zero regressions.

---

## Phase 2 — Shared 20-Feature Navigation & Global Header/Mobile Shell

### Scope

- Extend `src/types/index.ts`, `src/features/registry.ts`, and `src/lib/navigation.ts` to represent:
  - All 6 categories (`Plan`, `Move`, `Eat & Explore`, `Safety & Health`, `Stay & Connect`, `Money & Help`)
  - All 20 numbered features (keeping `#6` shared across `Plan` & `Eat & Explore`, plus `#10 My Trip` and `#20 Help Now` shared routes)
  - Safar Trust Score 6-level provenance schema alongside existing `DataProvenance` compatibility.
- Upgrade `SiteHeader.tsx` (desktop 6-category mega-menus, `Home`, `Search`, `Notifications`, `Profile`, direct `My Trip`, and prominent `Help Now` CTA) and `MobileBottomNav.tsx` (`Home`, `My Trip`, `Help Now`, `More` expandable category drawer, `Profile`).

### Dependencies

- Phase 1 complete and approved.
- Owner sign-off on spaced display labels (`Connectivity Finder`, `Local Experiences`, etc.) and `/connectivity` link preservation.

### Acceptance Criteria

- All 20 features are visible and keyboard-navigable (`Tab`, `Enter`, `Escape`) on both desktop mega-menus (`1440px`) and mobile `More` sheet (`375px`).
- Existing 5 features link to their working live routes; `#6` links to `/features/localpicks` from both `Plan` and `Eat & Explore`.
- Zero horizontal overflow, zero dead `<a>` hrefs, and full `AppShell` compatibility on all existing pages.

---

## Phase 3 — State Homepage, Maharashtra Hero, Forts Showcase & 6-State India Map

### Scope

- Replace/upgrade `src/app/page.tsx` dashboard hero & discovery sections while keeping `/connectivity` quick-search accessible:
  - Maharashtra default hero: **"Explore the land of Swarajya."** featuring verified **Raigad Fort + Sahyadri** imagery, **`Start My Journey`** & **`Explore Forts`** CTAs.
  - Verified destination cards for **Raigad, Rajgad, Shivneri, and Sinhagad** (strictly matching monument names to verified descriptions and verified imagery).
  - Interactive **India 6-state SVG map** & visual **6-state destination selector** (respecting `prefers-reduced-motion`).
  - **6 category entry points** + contextual Safar Trust recommendations.

### Dependencies

- Phase 2 complete.
- Verified monument photography/illustrations stored under `public/images/` (no unverified/mislabeled fort photos; resolve `generate_image` or source attributed Wikimedia assets).

### Acceptance Criteria

- Homepage defaults to **Maharashtra** (`Explore the land of Swarajya`), switches cleanly among all 6 states via map or state selector, passes WCAG contrast checks, and honors `prefers-reduced-motion`.

---

## Phase 4 — Coming Soon Feature Previews & Safar Trust Score UI

### Scope

- Create one reusable shared preview template component (not 15 separate ad-hoc pages!) for unimplemented features (`#2`, `#7`, `#8`, `#9`, `#11`, `#12`, `#13`, `#14`, `#15`, `#16`, `#17`, `#18`, `#19`) under `/features/[slug]` (with clean route mapping so `#6`, `#10`, `#20` hit their real shared modules).
- Each preview transparently states what the feature will solve, expected provenance classification (`Official source` / `Verified information` / `Community reported` / `Estimated` / `Sample/demo data` / `Needs verification`), planned integrations, and **"Coming Soon"** status — never pretending to have live telemetry.
- Introduce a reusable `<SafarTrustBadge />` / score-breakdown component matching Safar Trust Score criteria.

### Dependencies

- Phase 3 complete.

### Acceptance Criteria

- Clicking any unimplemented item from mega-menus, `More` drawer, or homepage categories loads a clean, zero-404 preview page clearly marked `Coming Soon`.
- Zero invented prices, visas, clinic slots, or safety certifications appear on preview pages.

---

## Phase 5 — `Help Now` Global Problem-Triage Flow

### Scope

- Build shared `/help-now` route and globally accessible problem-triage trigger across desktop and mobile navigation (`AppShell`, `SiteHeader`, `MobileBottomNav`).
- Problem-first workflows: medical help → `#4 VerifiedCareFinder` + `112 / 108` disclaimer; feeling unsafe → `#2 Women-First Safety` + verified helpline guidance; lost / offline / dead battery → `#1 Connectivity` / `#3 PowerMap` / `#19 Transport` guidance; fare / menu / language issue → `#8 Fair Price` / `#5 MenuLens` / `#9 Phrase Helper` / `#12 Currency`.
- Optional consent-transparent AI/rule classifier using server-only keys (falling back cleanly to deterministic triage when no AI key is configured).

### Dependencies

- Phase 4 complete.

### Acceptance Criteria

- Reachable in one click/tap from every screen (`desktop` and `375px mobile`).
- Reduced-motion-compliant triage transition, clear disclaimers, and zero fabricated live emergency responders.

---

## Phase 6 — `My Trip` Workspace & Post-Trip Homepage Mode

### Scope

- Build shared `/my-trip` 7-tab workspace (`Overview`, `Itinerary`, `Map`, `Budget`, `Bookings`, `Documents`, `Alerts`) backed by URL `?tab=...` state.
- Connect saved `#6 LocalPicks` bookmarks, `#4 VerifiedCareFinder` saved/compared clinics, and `#1`/`#3` nearby map pins into `My Trip` (respecting `LocalPicks` sensitive-location coordinate redaction!).
- Enable homepage post-trip-start state showing current destination, today's itinerary, alerts, and quick `Help Now` access once a trip is active.

### Dependencies

- Phase 5 complete.
- Owner decision on guest-local vs. authenticated Supabase persistence for trip records (and new Supabase migration + RLS if persisted server-side).

### Acceptance Criteria

- All 7 tabs switch cleanly via URL params, `Map` tab enforces sensitive-location redaction, `Budget` tab never turns unknown/`NULL` medical fees into ₹0, and both pre-trip and active-trip homepage views pass mobile (`375px`) and desktop (`1440px`) checks plus `lint`, `typecheck`, unit tests, and `build`.
