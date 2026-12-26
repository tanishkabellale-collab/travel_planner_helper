# Safar Go — Master Implementation Rules & Teammate Guardrails

> **Audience:** Project Owner, AI Coding Agents, and All Contributors  
> **Rule Priority:** These rules apply to all future work alongside `docs/development-guide.md`.

---

## 1. Preserve All Existing Working Modules

- **Protected Implemented Modules (Do Not Break or Rewrite Unnecessarily):**
  - `#1 Smart Connectivity Finder` (`/connectivity`, `/connectivity/[id]`, `/api/connectivity*`)
  - `#3 PowerMap` (`/features/powermap`, `/features/powermap/[id]`, `/api/powermap*`)
  - `#4 VerifiedCareFinder` (`/features/verified-care`, `/features/verified-care/[id]`, `/api/verified-care*`)
  - `#5 MenuLens` (`/features/menulens`, `/api/menulens*`)
  - `#6 LocalPicks` (`/features/localpicks`, `/api/localpicks*`)
- **Feature Isolation:** Modules inside `src/features/<slug>/` **must never import directly from another feature module**. Cross-feature orchestration (such as `Help Now` routing or `My Trip` aggregation) happens cleanly through shared navigation/types/public APIs or thin orchestration layers.
- **Database Safety:** Never reset the Supabase database or alter previously applied migrations (`001`–`007`). Any new schema requirement must be introduced as an additive numbered migration (`008+`) with explicit RLS and reviewed SQL before execution.
- **Preserve Teammate Changes:** Inspect `git status` and target files before editing. Never blindly revert or overwrite teammate work.

---

## 2. Shared Design System & Component Reuse

- **Reuse Existing Primitives First:** Always build with `AppShell`, `PageContainer`, `PageHeader`, `Badge`, `Button`/`LinkButton`, `Card`, `ErrorBoundary`, `Input`, `Icons`, and `StateViews` (`LoadingState`, `EmptyState`, `ErrorState`).
- **One Shared Design System:** Do not fork separate layouts per state. Maintain the 80–85% shared core (`Manrope` + `JetBrains Mono`, 8pt spacing, 1px hairline borders, accessible contrast, `:focus-visible` outlines) and confine state identity strictly to the 15–20% theme/hero/motif layer.
- **Responsive & Motion Standards:** Test all UI at `375px` mobile and `1440px` desktop with zero horizontal overflow, semantic HTML (`<button>`, `<a>`, `<label>`), `Escape`-closable dialogs, and `prefers-reduced-motion` fallbacks.
- **Avoid Duplicate Pages:**
  - `#6 Local Experiences` / `LocalPicks` appears in both **Plan** and **Eat & Explore** navigation menus, yet uses **one module** (`src/features/localpicks/`) and **one route** (`/features/localpicks`).
  - `#10 My Trip` and `#20 Help Now` use single shared routes.
  - Unimplemented features (`#2`, `#7`–`#19` excluding implemented modules) must share a single parameterized preview component rather than duplicating boilerplate across 15 files.

---

## 3. Data Honesty, Historical Accuracy & AI Boundaries

- **Explicit Provenance Labeling:** Every data item and UI card must display honest trust/provenance status (`Official source`, `Verified information`, `Community reported`, `Estimated`, `Sample/demo data`, or `Needs verification`).
- **Never Label Simulated Data as Live or Verified:** Keep Pune demo records (`is_demo = true` / `is_synthetic = true`) visibly badged. Never present unknown fees as ₹0 (`VerifiedCareFinder` rule) or dishes as `"allergen-safe"` (`MenuLens` rule).
- **Never Fabricate Critical Safety/Travel Claims:** Never invent medical availability, emergency phone numbers, visa/permit rules, live transit schedules, metered tariffs, or objective safety guarantees.
- **Historical & Heritage Image Accuracy:** For Maharashtra and all other states, verify fort descriptions before publishing and **never** attach an unrelated fort photo/illustration under a Raigad, Rajgad, Shivneri, or Sinhagad label. Never render Chhatrapati Shivaji Maharaj as a cartoon mascot.
- **Utility-First AI:** Use AI strictly for genuine tasks (itinerary structuring, MenuLens OCR/translation, Help Now triage classification) with explicit server-only keys, graceful non-AI fallbacks, and zero decorative chatbots.

---

## 4. Security, Privacy & Verification Gates

- **Secrets:** Store secrets strictly in `.env.local` (gitignored). Server-only keys (`SUPABASE_SERVICE_ROLE_KEY`, optional `MENULENS_*` keys, future AI keys) must never reach browser bundles (`"use client"`).
- **Privacy Preservation:** Preserve `LocalPicks` sensitive-location redaction (`public_latitude`/`public_longitude` and exact distance stay `null`) and `MenuLens` transient image/allergy-profile handling (in-memory only, never persisted to database or IndexedDB).
- **Mandatory Local Checks Before Reporting Completion:**

  ```bash
  npm run lint
  npm run typecheck
  npm run build
  ```

  Plus all feature unit test suites (`care-logic.test.ts`, `menulens-*.test.ts`, `localpicks-*.test.ts`) and browser verification when available. Only claim checks as passed if directly run and observed.

---

## 5. Phase Gate Approval Rule

- **Explicit Owner Approval Between Phases:** Wait for explicit project-owner approval before advancing from documentation to Phase 1, and before starting each subsequent roadmap phase (`Phase 1` → `Phase 2` → ... → `Phase 6`).
- **Git Discipline:** Do not commit or push automatically without explicit owner approval, and exclude all `.env*`, credentials, logs, and temporary build outputs.
