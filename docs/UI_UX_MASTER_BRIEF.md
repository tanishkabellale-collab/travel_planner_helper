# Safar Go — UI/UX Master Brief

> **Status:** Approved Target Architecture (Documentation Only — Current UI Follows Earlier Layout)  
> **Rule:** 80–85% unified Safar Go system; 15–20% state-contextual surface & storytelling layer.

---

## 1. Visual Design System & Design Rules

### Current Codebase Baseline

- **Styling (`src/app/globals.css`):** Tailwind CSS v4 tokens mapped to Safar Go's current Orange/Black/White theme (`--surface: #fafafa`, `--surface-elevated: #ffffff`, `--text-primary: #111111`, `--text-muted: #52525b`, `--accent: #ea580c`, `--border-subtle: #e4e4e7`).
- **Typography (`src/app/layout.tsx`):** `Manrope` (`--font-manrope`, sans-serif) and `JetBrains Mono` (`--font-jetbrains`, tabular numeric badges/metrics).
- **Shared Primitives (`src/components/ui/`):** `Badge`, `Button`/`LinkButton`, `Card`, `ErrorBoundary`, `Icons`, `Input`, `StateViews` (`LoadingState`, `EmptyState`, `ErrorState`).

### Approved Target UI Rules

- **Single Design System:** Do not create six micro-sites. Maintain identical card anatomy, 1px hairline borders, 8pt spatial grid (`4, 8, 12, 16, 24, 32, 48px`), button hierarchy, map styling, `My Trip` shell, `Help Now` triggers, and Trust Score pills across every state.
- **Warm, Modern, Indian-Inspired Aesthetic:** Neutral base canvas with a single primary sans typeface (`Manrope`), crisp contrast, and restrained state accents (`15–20%` of chrome/hero surface). Avoid heavy glassmorphism, excessive gradients, or decorative motion.
- **Full State & Accessibility Contract:**
  - Every async view implements `LoadingState` (layout-preserving skeleton), `EmptyState`, and `ErrorState` with retry.
  - Strict `:focus-visible` keyboard outline, semantic `<button>` / `<a>`, focus-trapped modals closing on `Escape`, and `prefers-reduced-motion` compliance on all animations.

---

## 2. Navigation Architecture (All 20 Features)

### Desktop Header (`SiteHeader` Target vs. Current State)

| Element              | Approved Target                                                                                                                                              | Current Implementation (`SiteHeader.tsx`)                                                           | Conflict / Gap                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Brand**            | `SAFAR GO` logo + Home link                                                                                                                                  | `BrandLogo` linking to `/`                                                                          | Minor alt-text tagline update needed.                                                                                                                |
| **Primary Nav**      | **6 expandable mega-menus** (`Plan`, `Move`, `Eat & Explore`, `Safety & Health`, `Stay & Connect`, `Money & Help`) showing feature cards for all 20 features | Flat links: `Explore`, `My Trip` (`Soon` disabled span), `Safety` (`Soon` disabled span), `Profile` | **Conflict:** No mega-menus or 6-category grouping yet; all 5 active modules are currently listed only in `SidebarNav` / `MobileNav` / `ModuleGrid`. |
| **Direct Utilities** | `Home`, `Search`, `Notifications`, `Profile`, direct **`My Trip`** & **`Help Now`** access                                                                   | `Online/Offline` badge, `Pune, IN (Demo)` chip, `Profile` popover or Sign in/up                     | **Gap:** Global `Search` modal/bar, `Notifications` inbox, direct active `My Trip`, and global `Help Now` CTA are not yet built.                     |

### Mobile Navigation (`MobileBottomNav` Target vs. Current State)

- **Approved Target:** Bottom bar keeping `Home`, `My Trip`, `Help Now`, and `More` (expandable category sheet surfacing all 6 categories / 20 features) plus `Profile`/account access cleanly reachable.
- **Current Implementation (`MobileBottomNav.tsx`):** 5 static slots (`Home`, `Explore -> /connectivity`, `My Trip [Soon]`, `Safety [Soon]`, `Profile/Sign in`), paired with slide-over `MobileNav` drawer listing the 5 `FEATURE_MODULES`.
- **Conflict:** `Explore` points strictly to `/connectivity`, `Help Now` is missing, and the expandable 6-category `More` drawer is not yet implemented.

### Navigation Integrity Rules

- Implemented features (`#1`, `#3`, `#4`, `#5`, `#6`) open their working routes.
- Unimplemented features (`#2`, `#7`–`#20`) **must appear visibly** and route to clearly labeled `Coming Soon` preview screens (never hidden, never faking live capability).
- Shared modules (`#6 Local Experiences` in `Plan` & `Eat & Explore`, `#10 My Trip`, `#20 Help Now`) point to one shared route and one module source of truth.

---

## 3. Homepage Experience

### Active-State Explorer (Default Pre-Trip View)

1. **Safar Go Header & Mega-Menu Navigation** (with prominent `Help Now` trigger).
2. **State-Specific Hero (Default: Maharashtra):**
   - Headline direction: **"Explore the land of Swarajya."**
   - Visual focus: **Raigad Fort & Sahyadri landscape**.
   - Primary CTAs: **`Start My Journey`** (opens/initiates `My Trip` flow) and **`Explore Forts`** (Maharashtra fort heritage showcase: Raigad, Rajgad, Shivneri, Sinhagad).
3. **Visual 6-State Destination Selector & Interactive India Map:** Allows switching active showcase state among Maharashtra, Kerala, Uttar Pradesh, Assam, Rajasthan, and Himachal Pradesh.
4. **Six Category Entry Points:** Quick cards matching the 6 mega-menu categories (`Plan`, `Move`, `Eat & Explore`, `Safety & Health`, `Stay & Connect`, `Money & Help`).
5. **Contextual Recommendations:** Feature-linked highlights grounded in Safar Trust Score provenance (replacing the current connectivity-only `NearbyMapPreview` on `src/app/page.tsx`).
6. **Prominent `Help Now` Access:** Persistent emergency/problem triage bar/FAB across desktop and mobile.

### Post-Trip-Start View (Planned Active Trip Mode)

Once a traveler starts or activates a trip in `My Trip`, the homepage shifts smoothly above the fold to display:

- Active destination & current state theme
- Today's itinerary summary & upcoming stops
- Relevant route/weather/verification alerts
- One-tap **`Help Now`** access

---

## 4. `My Trip` — Central Journey Workspace (Planned)

Planned dedicated route (`/my-trip` or `/features/my-trip` — shared entry from homepage, header, and mobile bar) containing **7 tabs** (URL search-param synced `?tab=...`):

1. **Overview:** Trip dates, state/city summary, readiness checklist, linked saved picks.
2. **Itinerary:** Day-by-day timeline linking forts, local experiences (`#6`), transit (`#19`), and slots.
3. **Map:** Unified Leaflet + OpenStreetMap view aggregating saved places, clinics, hotspots, and charging spots (preserving sensitive-area redaction).
4. **Budget:** Linked estimates across `#7 True Cost Calculator`, `#6 LocalPicks` costs, and `#4 VerifiedCareFinder` fee estimates (respecting unknown `NULL` fee flags).
5. **Bookings:** User-entered booking notes/references (non-transactional in demo scope).
6. **Documents:** Entry/visa (`#14`), insurance (`#17`), and offline verification checklist (local/explicitly user-consented).
7. **Alerts:** Crowd advisories (`#13`), verification expiry warnings, and travel notices.

---

## 5. `Help Now` — Global Problem-Triage Flow (Planned)

- **Entry Point:** Persistent accessible action on desktop header, mobile bottom bar, and homepage hero/sections.
- **Problem-First Flow (No Feature Guessing):**
  1. User selects what is happening right now:
     - _"I need a doctor or clinic"_ → guides directly to `#4 VerifiedCareFinder` + local emergency numbers (`112 / 108` disclaimer).
     - _"I feel unsafe / need safe transit"_ → guides to `#2 Women-First Safety` preview / local verified emergency guidance (never fabricating live police/responder claims).
     - _"I am lost or need offline signal / power"_ → guides to `#1 Connectivity Finder` / `#3 PowerMap` / `#19 Local Transport` preview.
     - _"I have a fare / taxi / menu / bill dispute"_ → guides to `#8 Fair Price & Scam Guide` preview / `#5 MenuLens` / `#9 Language & Phrase Helper` preview / `#12 Currency Helper` preview.
  2. Optional AI/rule classifier assists free-text problem routing while keeping all clinical, safety, and emergency outputs strictly non-prescriptive and verified-source transparent.

---

## 6. Three Planned Animated Experiences & Safar Trust Score

### Meaningful Animations (Strictly `prefers-reduced-motion` Compliant)

1. **State Hero Transition:** Cross-fade and subtle parallax/accent shift when switching between the 6 supported state heroes.
2. **Interactive 6-State India Map:** SVG map highlighting Maharashtra, Kerala, Uttar Pradesh, Assam, Rajasthan, and Himachal Pradesh with hover/focus state previews and click-to-switch behavior.
3. **Help Now Triage Flow:** Step-by-step problem selection drawer/modal transition leading to targeted assistance cards.

### Safar Trust Score (6-Level Data Honesty Upgrade)

Current `src/types/index.ts` defines **4** provenance values (`verified`, `community-reported`, `simulated`, `unknown`). The Master Brief expands transparency into **6 explicit classifications** plus an explainable evidence breakdown:

| Approved Trust Classification | Meaning & Guardrails                                                             | Mapping to Current `DataProvenance`                 |
| ----------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------- |
| **Official source**           | Government, municipal, or statutory board data directly referenced               | _Not yet modeled separately_ (subset of `verified`) |
| **Verified information**      | Verified against documented registry/audit timestamp (`verifiedAt`)              | `verified`                                          |
| **Community reported**        | Crowdsourced traveler/local logs (`PowerMap` reports, `LocalPicks` logs/reviews) | `community-reported`                                |
| **Estimated**                 | Calculated fares, prototype heuristic scores, or time/cost approximations        | _New explicit distinction needed_                   |
| **Sample/demo data**          | Synthetic Pune/demo seed records (`is_demo = true` / `is_synthetic = true`)      | `simulated`                                         |
| **Needs verification**        | Missing fee, unverified host/doctor, expired evidence, `Menu B` unlisted items   | `unknown` / expired state                           |

**Rule:** Never auto-promote `Sample/demo data` or `Needs verification` into `Verified information` or `Official source`, and never invent medical slots, emergency numbers, prices, or visa rules.
