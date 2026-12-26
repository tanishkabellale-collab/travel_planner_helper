# Safar Go — Product Vision & Scope

> **Status:** Approved Master Product Context (Phase 0 Documentation Refresh — Not Yet Implemented in UI)  
> **Scope Notice:** This document captures the approved product direction and reconciles it with the current repository implementation as of commit `c39f73e`.

---

## 1. Brand Identity & Core UX Principle

| Field               | Approved Direction                               | Current Codebase State                                                                                        | Conflict / Action Required                                                                                                                    |
| ------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Brand**           | **SAFAR GO**                                     | **Safar Go** (`BrandLogo`, `layout.tsx`, `README.md`)                                                         | Aligned (casing update in hero/marketing headings optional).                                                                                  |
| **Primary Tagline** | **Your verified local travel companion.**        | _Your trusted local guide, exactly when you need it._ (`src/app/layout.tsx`, `BrandLogo.tsx`, `AppShell.tsx`) | **Conflict:** Text differs in 4 components/docs. Needs owner sign-off to replace while ensuring `"verified"` does not misrepresent demo data. |
| **Supporting Line** | **Plan smarter. Travel safer. Explore locally.** | Not present in UI                                                                                             | Needs placement under homepage hero / metadata after approval.                                                                                |

### Core UX Principle

> **"Don't make travelers search for the right feature. Understand what they need and guide them to the right help."**

Currently, [ExploreSearchHero.tsx](file:///c:/Users/LOQ/Documents/travel_planner_helper/travel_planner_helper/travel_planner_helper/src/components/dashboard/ExploreSearchHero.tsx) routes the homepage search form directly to `/connectivity?q=...`. Under the approved direction, the platform evolves from five separate feature launchers into a **goal- and problem-first travel companion** uniting local discovery, transport, food, healthcare, safety, connectivity, and payments.

---

## 2. Target Users & Problems Solved

1. **First-time & Heritage Travelers (State Discovery Track):** Visitors exploring Indian states starting with **Maharashtra** (fort heritage, Sahyadri landscapes, regional cuisine, intercity planning) who need verified historical context, fair transport/price baselines, and accessible itineraries.
2. **Solo, Women & Health-Sensitive Travelers:** Travelers prioritizing safety check-ins, verified medical access with transparent fee structures, dietary/allergen safety on local menus, and low-crowd local experiences.
3. **Practical On-the-Move Travelers:** Commuters, remote workers, and international visitors facing immediate friction — dead batteries, unstable connectivity, language barriers, currency confusion, lost routes, or taxi disputes.

---

## 3. Product Pillars & Capabilities

- **Guided Triage (`Help Now`):** Problem-first entry point (medical help, feeling unsafe, lost route, payment/taxi dispute) that classifies need and routes users directly to relevant modules or local emergency actions without forcing them to memorize 20 feature names.
- **State-Anchored Discovery (6 Supported States):** Unified Safar Go interface with state-specific hero storytelling, destinations, cultural accents, and an interactive India map — **Maharashtra** first and default.
- **Central Journey Workspace (`My Trip`):** Unified hub holding Overview, Itinerary, Map, Budget, Bookings, Documents, and Alerts, reflected back onto the homepage once a trip is active.
- **Safar Trust Score & Data Honesty:** Explicit provenance separation (`Official source`, `Verified information`, `Community reported`, `Estimated`, `Sample/demo data`, `Needs verification`) with zero invented clinical availability, prices, emergency contacts, entry rules, or safety claims.
- **Task-Oriented AI (No Decorative Chatbots):** Restricted strictly to high-utility tasks — itinerary planning assistance, menu OCR/understanding, translation, and Help Now problem classification — always subject to disclosure, consent, and deterministic safety boundaries.

---

## 4. Hackathon Goals & Existing Foundation

The repository already ships a working Phase 0–5 technical baseline:

- **Live Implemented Demo Modules (5 of 20 features):** `#1 Smart Connectivity Finder`, `#3 PowerMap`, `#4 VerifiedCareFinder`, `#5 MenuLens`, and `#6 LocalPicks`, all running on Next.js `16.5.3` App Router, React `19.3.1`, TypeScript (`strict: true`), Tailwind CSS v4, Leaflet + OpenStreetMap, Supabase Auth, and Supabase PostgreSQL + PostGIS.
- **Hackathon Demo Focus:** Preserve all 5 implemented modules, upgrade the shared shell/navigation to surface the full **20-feature Safar Go vision** (with honest `Coming Soon` previews for unimplemented features), deliver the **Maharashtra-first** (`Explore the land of Swarajya`) experience and 6-state selector, and add `Help Now` + `My Trip` foundations incrementally under owner review.

---

## 5. Approved Requirements vs. Open Questions

### Approved Requirements

- Keep 80–85% of UI shared across one design system; adapt 15–20% per state.
- Set **Maharashtra** (`Explore the land of Swarajya`, Raigad Fort + Sahyadri focus; Raigad, Rajgad, Shivneri, Sinhagad) as the default and first hackathon state (never Rajasthan by default).
- Expose all **20 numbered features** across 6 categories so users see platform breadth, with unimplemented ones opening honest `Coming Soon` previews.
- Never fabricate real-world medical, safety, emergency, entry, or pricing records as verified.

### Open Questions for Owner Decision

1. **Pune Demo Data Placement:** All 5 existing modules seed synthetic **Pune** datasets (`Pune` is in Maharashtra). Confirm whether existing Pune service records remain as Maharashtra city-level fixtures alongside new Raigad/Sahyadri fort highlights, or whether city tags should expand beyond Pune in Hackathon Demo v1.
2. **Tagline Rollout & `"Verified"` Copy Guardrail:** Confirm updating `"Your trusted local guide, exactly when you need it."` to `"Your verified local travel companion."` + `"Plan smarter. Travel safer. Explore locally."`, while keeping `"Demo Data"` banners on simulated modules so `"verified"` is never mistaken for live directory certification.
3. **Authentication Requirement for `My Trip`:** Decide whether `My Trip` drafts are guest-local first (localStorage/URL) with Supabase sync for signed-in users, or sign-in required.
4. **AI Providers for Planned Tasks:** Confirm whether planned AI problem classification (`Help Now`) and itinerary generation should use rule-based deterministic flows first with optional OpenAI-compatible server env keys (matching MenuLens's optional `MENULENS_*` pattern).
