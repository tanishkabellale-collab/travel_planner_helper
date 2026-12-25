# Feature #5 — Menu Lens: Analysis & Implementation Plan

> **Phase:** Planning & Analysis Only (No implementation started)  
> **Project:** Safar Go (Traveler Helper Platform)  
> **Registered Module:** `menulens` (`src/features/menulens/index.ts`) → `/features/menulens`  
> **Specification Sources:** `Feature_5_Menu_Lens_Report.pdf` & `Menu_Lens_Dataset_Supabase.zip`

---

## 1. Inspection Findings

### 1.1 Existing Project Architecture & Integration Points

- **Feature Registry & Navigation:**
  - `src/features/menulens/index.ts` already defines `menuLensFeature` (`slug: "menulens"`, `number: 5`, `plannedRoute: "/features/menulens"`, `status: "planned"`).
  - `src/features/registry.ts` aggregates all five feature modules and feeds `src/lib/navigation.ts` (`NAV_ITEMS`) and `src/components/dashboard/ModuleGrid.tsx`.
  - Active feature route highlighting is handled cleanly via path checks in `src/components/layout/SiteHeader.tsx` (`isExploreActive`) and `src/components/layout/MobileBottomNav.tsx` (`isExplore`).
- **Completed Features (Must Remain Unchanged):**
  - Feature #1 — Smart Connectivity Finder (`/connectivity`, `/api/connectivity*`, Migrations `001`–`003`)
  - Feature #3 — PowerMap (`/features/powermap`, `/api/powermap*`, Migration `004`)
  - Feature #4 — VerifiedCareFinder (`/features/verified-care`, `/api/verified-care*`, Migration `005`)
- **Shared Contracts & Conventions:**
  - API responses use `ApiResponse<T>` / `apiSuccess` / `apiError` from `src/lib/errors.ts` with explicit `provenance` metadata (`src/types/index.ts`: `"verified" | "community-reported" | "simulated" | "unknown"`).
  - Environment variables are validated non-destructively in `src/lib/env.ts` (`getPublicEnv()`, `getServerEnv()`); server-only secrets must never carry `NEXT_PUBLIC_` or be serialized to the browser.
  - Design system tokens in `src/app/globals.css`: Surface `#FAFAFA`, Elevated `#FFFFFF`, Primary Text `#111111`, Muted `#52525B`, Accent `#EA580C`, Borders `#E4E4E7`, typography `Manrope` + `JetBrains Mono`.
- **Workspace Note on `docs/features/feature-5/`:**
  - `docs/features/feature-5/` did not previously exist in the repository; the Feature 5 report (`Feature_5_Menu_Lens_Report.pdf`) and dataset (`Menu_Lens_Dataset_Supabase.zip`) were located on local disk and inspected in full.

---

### 1.2 Menu Lens Report & Dataset Inventory

From `Feature_5_Menu_Lens_Report.pdf` and `Menu_Lens_Dataset_Supabase.zip`:

| Asset                 | Contents & Counts                                                                                                                                                                                              | Key Observations                                                                                                                                                                                                                                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dishes.csv`          | 50 generic regional dishes (`id`, `name`, `name_mr`, `description`, `region`, `spice_estimate`, `typical_ingredients`)                                                                                         | Regions: Maharashtra, Konkan, South India, North India, India. Spice levels: `mild`, `mild-medium`, `medium`, `medium-hot`, `hot`. Illustrative recipes only.                                                                                                                                                                                                      |
| `staff_phrases.csv`   | 20 trilingual cards (`english`, `hindi`, `marathi`, `review_status`)                                                                                                                                           | **100% of rows have `review_status = 'pending'`**. No native speaker review has been performed yet; UI must preserve `'pending'` status rather than showing them as approved.                                                                                                                                                                                      |
| `demo_menus.json`     | 3 fictional menus (15 items total, 5 each)                                                                                                                                                                     | **Menu A** (`Demo A – Detailed`, English): explicit ingredient descriptions (`stated_on_menu`). **Menu B** (`Demo B – Names only`, English): `description: null` (`typical_recipe` + `unknown`). **Menu C** (`Demo C – Marathi`, `mr`): Marathi names/descriptions for items 11 & 13 (`stated_on_menu`), names-only for 12, 14, 15 (`typical_recipe` + `unknown`). |
| `schema_and_seed.sql` | 10 relational tables in a private `menu_lens` schema (`allergens`, `ingredients`, `ingredient_allergens`, `dishes`, `dish_ingredients`, `menus`, `menu_items`, `item_evidence`, `staff_phrases`, `diet_rules`) | 10 allergens (`8` FSSAI packaged-food reference + `2` app additions: `sesame`, `mustard`), `55` ingredients with `diet_group`, `22` `ingredient_allergens` links, `3` diet rule definitions (`vegetarian`, `vegan`, `jain_custom`), and `item_evidence` rows marking every demo item with explicit `unknown` cross-contact & unlisted ingredient entries.          |

**Critical Edge Cases Identified in the Dataset:**

1. **Combined `peanut_tree_nut` code:** Both peanuts (`peanut`) and tree nuts (`almond`, `cashew`, `pistachio`) share `allergen_code = 'peanut_tree_nut'` in `ingredient_allergens`, while `dishes.csv` / `ingredients` identify the exact ingredient. Individual peanut vs. tree-nut exclusions must evaluate the specific `ingredient` record (`peanut` vs. `almond`/`cashew`/`pistachio`) in addition to the combined allergen code!
2. **`role = 'optional'`:** `dish_ingredients` schema permits `role IN ('typical', 'optional')`, though all seeded rows currently use `'typical'`. The rules engine must explicitly handle `'optional'` ingredients (e.g., optional cashew/peanut garnish) as `Confirm`, plus support unit test fixtures for optional nuts.
3. **`sulphites` threshold rule:** Unknown sulphite concentration (`>= 10 mg/kg` FSSAI threshold applies only to packaged food) must NEVER be assumed below threshold; surface as `Unknown` (or `Confirm` if sulphite-preserved ingredient is listed).
4. **Generic composite ingredients:** Ingredients such as `bread`, `mixed flour`, `oil`, `soy sauce` carry hidden-component uncertainty (e.g., `bread` maps to `gluten_cereals`, while dairy/egg in commercial pav/bread is unlisted unless confirmed). Generic ingredients must carry explicit `"Ask staff / generic composite ingredient"` notes.

---

## 2. Schema Adaptation Strategy (Supabase Migration 006)

Do **not** execute `menu_lens/schema_and_seed.sql` directly:

- The ZIP SQL creates an unexposed `menu_lens` schema with no public read policies and non-idempotent `INSERT`s (`item_evidence` uses `generated always as identity`).
- To match Safar Go's `public` schema convention (alongside Migrations `001`–`005` where `connectivity_*`, `powermap_*`, and `care_*` live), adapt all tables into `public` with a `menulens_` prefix:

| ZIP Table (`menu_lens.*`) | Adapted Table (`public.menulens_*`)    | Adaptation Notes                                                                                                                                                             |
| ------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allergens`               | `public.menulens_allergens`            | Add `is_published`, `created_at`, `updated_at`                                                                                                                               |
| `ingredients`             | `public.menulens_ingredients`          | Preserve `diet_group` (`plant_or_other`, `dairy`, `meat`, `fish`, `shellfish`, `egg`, `honey`, `onion`, `garlic`, `root_vegetable`); add `is_composite_generic` note support |
| `ingredient_allergens`    | `public.menulens_ingredient_allergens` | Composite PK `(ingredient_id, allergen_code)`                                                                                                                                |
| `dishes`                  | `public.menulens_dishes`               | Add `slug` unique column, `is_demo`, `is_published`, `updated_at`                                                                                                            |
| `dish_ingredients`        | `public.menulens_dish_ingredients`     | Preserve `role IN ('typical', 'optional')`                                                                                                                                   |
| `menus`                   | `public.menulens_menus`                | Add `slug` unique (`demo-a-detailed`, `demo-b-names-only`, `demo-c-marathi`), `fictional boolean default true check (fictional)`, `is_published`                             |
| `menu_items`              | `public.menulens_menu_items`           | Preserve `dish_id`, `original_name`, `description`, `price_inr`, `menu_language`, `match_status`, `halal_statement`, `halal_certification_stated`, `is_demo`                 |
| `item_evidence`           | `public.menulens_item_evidence`        | Use deterministic `id integer primary key` (or unique natural key) in seed so `ON CONFLICT DO UPDATE` makes `seed_menulens.sql` 100% repeatable without duplicate rows       |
| `staff_phrases`           | `public.menulens_staff_phrases`        | Preserve `review_status IN ('pending', 'approved', 'rejected')` defaulting `'pending'`                                                                                       |
| `diet_rules`              | `public.menulens_diet_rules`           | Preserve `vegetarian`, `vegan`, `jain_custom` rules                                                                                                                          |

**Security & RLS Policy Design (`202612250006_menulens_schema_and_rls.sql`):**

- Enable RLS on all 10 `menulens_*` tables.
- Revoke default privileges; grant `USAGE ON SCHEMA public` and `SELECT` only to `anon, authenticated` with `USING (is_published = true)`.
- Restrict `INSERT`, `UPDATE`, `DELETE` exclusively to admins (`(auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'`).
- **Privacy Guarantee:** Do **not** create server tables for storing uploaded menu photos or personal user allergy profiles.

---

## 3. Dependencies, External Services, OCR, Translation & Offline Storage

### 3.1 OCR & Vision Extraction (Two-Tier Adapter)

| Mode                           | Dependency / API                                                                               | Key / Network Requirement                                                                   | Privacy & Consent Behavior                                                                                                                                                                |
| ------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **No-Key Fallback (Baseline)** | `tesseract.js` (`eng`, `mar`, `hin` traineddata) running in client Web Worker                  | Zero API keys; client-side execution                                                        | Raw image never leaves the browser; works after language pack download/cache                                                                                                              |
| **Optional Server Vision API** | Provider-agnostic adapter (`MenuVisionProvider` interface) behind `POST /api/menulens/extract` | Optional server-only env var (e.g. `MENULENS_VISION_API_KEY`, checked via `getServerEnv()`) | **Disabled unless user checks explicit consent box** disclosing external image processing; transient in-memory processing only—images are **never persisted** to disk or Supabase Storage |

- **Prompt-Injection Defense:** Treat all OCR/Vision output and pasted menu text strictly as **untrusted data**, never instructions: strip/ignore instruction-like directives, validate extracted schema via strict TypeScript type/bounds validation, and require a user **OCR Review Step** (`confirmed` / `uncertain` / `unmatched`) before running deterministic rules or matching dishes.
- **Price Parsing:** Extract numeric `INR` prices cleanly when present, treating missing/unreadable prices as `null` (`Unknown price`, never `0`).

### 3.2 Translation & Regional Dish Explanation

- **Curated Bilingual Assets:** Seeded catalog already supplies English + Marathi (`name`, `name_mr`) for 50 regional dishes, English/Marathi demo menus, and 20 `en` / `hi` / `mr` staff-question phrases (`review_status = 'pending'`).
- **Dynamic Text Translation (`MenuTranslationProvider`):**
  - When a user scans unseen text not in the 50-dish curated index, route through server-side `POST /api/menulens/translate` using an optional server-only translation key (`MENULENS_TRANSLATE_API_KEY`) when configured, or fall back cleanly to local curated dictionary matching + untranslated-text uncertainty notice when no key is set.
  - Label every dynamic/machine translation explicitly as `Automated translation — verify with staff` and preserve `review_status` on staff phrases (`Pending native review` badge in UI).

### 3.3 Offline Lookup (IndexedDB)

- Implement a lightweight native browser IndexedDB wrapper (`src/features/menulens/lib/menulens-offline.ts`, store `safargo_menulens_v1`) with **zero additional npm dependencies**:
  - Cache curated `dishes`, `ingredients`, `allergens`, `ingredient_allergens`, `diet_rules`, demo `menus`/`menu_items`/`item_evidence`, and `staff_phrases` (with explicit `review_status` and `syncedAt` timestamp).
  - Read transparently when offline or when user switches to Offline Cache view (`Offline / Cached` provenance badge).
  - **Explicitly excluded from persistence:** never store uploaded menu images or user allergy profiles in IndexedDB, `localStorage`, or cookies by default (preferences stay in ephemeral React session state unless user explicitly opts into temporary page URL parameters—and avoid embedding medical/allergy identities in shared URLs by default!).

### 3.4 Required Environment Variables (Optional Additions)

Update `src/lib/env.ts` (`getServerEnv()`) and `.env.example` with optional placeholders only (application must remain fully functional with Demo Menus A/B/C and client `tesseract.js` OCR even if both keys are omitted):

- `MENULENS_VISION_API_KEY` (Server-only, optional — enables consented server-side Vision menu extraction)
- `MENULENS_TRANSLATE_API_KEY` (Server-only, optional — enables server-side menu text translation for unseen dishes)

---

## 4. Deterministic Dietary & Allergen Rules Architecture

**Core Safety Principle:** AI/OCR may extract text and propose candidate dish matches, **but AI must never decide dietary suitability or allergen safety**. Every flag is computed deterministically in `src/features/menulens/lib/menulens-rules.ts` and linked to explicit evidence records.

### 4.1 Evidence Source Separation

Every evaluated ingredient or allergen factor tracks one of three provenance tiers:

1. `stated_on_menu`: Directly supported by `supporting_text` from the menu description (strongest stated evidence, still cannot prove cross-contact safety).
2. `typical_recipe`: Derived from curated illustrative dish ingredients (`menulens_dish_ingredients` with role `'typical'` or `'optional'`) — explicitly warned as _"Illustrative recipe; not confirmed on this menu"_.
3. `unknown`: Missing ingredient details, unmatched OCR item, generic composite ingredients, unlisted cross-contact risk, or unknown sulphite concentration (`>= 10 mg/kg` cannot be inferred from a recipe).

### 4.2 Deterministic Decision Outputs

Use strictly four clear states—**never** output `"Allergen-Free"` or `"Allergen-Safe"`:

- **`Warning` (Conflict Detected):** User exclusion or allergen matches a `stated_on_menu` ingredient/allergen (or high-confidence stated conflict).
- **`Confirm` (Check Required):** Exclusion matches a `typical_recipe` or `optional` ingredient (e.g., optional cashew/peanut topping, or names-only Menu B item), or `match_status` is `'uncertain'`, or dish involves composite ingredients / shared-oil risk / halal inquiry without explicit stated certification.
- **`Likely` (No Listed Conflict — Not Guaranteed Safe):** Curated/stated ingredients show no conflict with selected **dietary** preference (`vegetarian` / `vegan` / `jain_custom`), accompanied by explicit caveat: _"No listed conflict in available evidence; cross-contact and unlisted ingredients require staff confirmation."_ (For strict allergen exclusions, prefer **`Confirm — No listed match (cross-contact not excluded)`** over unqualified assurance so users are never led to treat absence of evidence as proof of absence!)
- **`Unknown`:** Item is `unmatched`, has no ingredient details (`typical_recipe` missing), or concerns `sulphites` threshold (`unknown`) / cross-contact.

### 4.3 Rule Details by Category

- **Allergens (`10` taxonomy codes):** 8 FSSAI packaged-food reference categories (`gluten_cereals`, `crustaceans`, `milk`, `egg`, `fish`, `peanut_tree_nut`, `soy`, `sulphites`) + 2 app additions (`sesame`, `mustard`), plus individual `peanut` vs. `tree_nut` ingredient matching (`almond`, `cashew`, `pistachio`). Show packaged-food reference disclaimer.
- **Vegetarian / Vegan:** Driven strictly by `menulens_diet_rules.groups_excluded` (`diet_group`). Unknown ingredients block a confident match.
- **Jain (User-Defined):** User toggles individual exclusions (`onion`, `garlic`, `root_vegetable` e.g., potato/colocasia, plus optional strict extensions); no single rigid rule imposed.
- **Halal:** Display certification **only** when `halal_certification_stated === true` on menu (`halal_statement`); otherwise display `"Not stated on menu — ask staff"` (never infer halal status from ingredients or name).
- **Spice Estimate:** Display curated `spice_estimate` tagged `"Recipe estimate — not guaranteed"`.

---

## 5. Safar Go UI & Feature Isolation Plan

- **Zero Breaking Changes to Existing Features:**
  - All Menu Lens code stays self-contained inside `src/features/menulens/`, `src/app/features/menulens/`, and `src/app/api/menulens/`.
  - Shared changes are limited strictly to activating `menuLensFeature` in `src/features/menulens/index.ts`, adding `pathname.startsWith("/features/menulens")` to active tab checks in `SiteHeader.tsx` & `MobileBottomNav.tsx`, updating `ModuleGrid.tsx` / `AppShell.tsx` subtitle copy, and adding optional server env keys to `src/lib/env.ts` & `.env.example`.
- **Visual Design (`#EA580C` Orange / `#111111` Black / `#FAFAFA` Surface / `#FFFFFF` Cards):**
  - Top safety & limitation banner (`Not food-safety certified · No medical advice · Never allergen-safe · Staff confirmation required`).
  - Demo Menu Switcher (`Menu A – Detailed`, `Menu B – Names only`, `Menu C – Marathi`) + Consent-Gated Scan/Upload Tab (with explicit pre-upload external-processing disclosure and Tesseract.js local OCR fallback) + Offline Cache status indicator.
  - Dietary & Allergen Control Panel (diet toggles, 10 FSSAI/app allergen filters + separate peanut/tree-nut check, Jain custom toggles, halal statement check) — kept in ephemeral React state by default (no forced persistence).
  - OCR / Input Review Drawer (`original_name`, editable parsed text, parsed `price_inr`, `match_status` badge `confirmed` / `uncertain` / `unmatched`).
  - Item Analysis Cards showing: Original + Translated name, price, `Warning` / `Confirm` / `Likely` / `Unknown` badges, **Evidence Traceability Drawer** separating `stated_on_menu` vs. `typical_recipe` vs. `unknown`, estimated spice range, and contextual **Staff Question Cards** (English + Hindi + Marathi) displaying `"Pending native-speaker review"` status badges.

---

## 6. Phased Implementation Plan & Acceptance Criteria

### Phase 1 — Schema, Migration 006 & Repeatable Seed

- **Deliverables:** `supabase/migrations/202612250006_menulens_schema_and_rls.sql`, `supabase/seed_menulens.sql`, `scripts/seed-menulens.mjs`.
- **Acceptance Criteria:**
  - All 10 `menulens_*` tables live in `public` with RLS enabled, `anon`/`authenticated` `SELECT`-only access (`is_published = true`), and admin-only writes.
  - Re-running `supabase/seed_menulens.sql` produces exact counts (`50` dishes, `55` ingredients, `10` allergens, `3` fictional menus, `15` menu items, `20` `pending` staff phrases) with zero duplicate rows.

### Phase 2 — Deterministic Rules Engine, Types & Unit Tests

- **Deliverables:** `src/features/menulens/types.ts`, `lib/menulens-rules.ts`, `lib/menulens-matching.ts`, `lib/menulens-pricing.ts`, `lib/menulens-validation.ts`, `lib/menulens-rules.test.ts`.
- **Acceptance Criteria (Unit-Tested Scenarios):**
  1. Menu C (`कांदे पोहे`) with English + peanut exclusion flags `Warning` traced to `stated_on_menu` (`शेंगदाणे` / peanut).
  2. Menu B (`Misal Pav`, names only) surfaces `Confirm` (`typical_recipe`) and `Unknown` (cross-contact/unlisted) without fabricated certainty.
  3. Menu A (`Pav Bhaji`) flags `stated_on_menu` conflicts for wheat/gluten and butter/milk.
  4. Optional nut ingredient (`role = 'optional'`) produces `Confirm` rather than passing silently.
  5. Jain user exclusions (`onion`, `garlic`, `root_vegetable`) flag `Poha`, `Dal Tadka`, `Pav Bhaji`, `Alu Vadi` accurately.
  6. Halal check reports `"Not stated on menu — ask staff"` unless `halal_certification_stated = true`.
  7. Sulphites return `Unknown` when concentration cannot be verified; never treated as `< 10 mg/kg`.
  8. No output ever uses `"allergen-safe"` or `"allergen-free"`.

### Phase 3 — Data Repository, Consent-Gated Vision/OCR & Extraction Review

- **Deliverables:** `lib/menulens-repository.ts`, `lib/menulens-ocr.ts` (client `tesseract.js` Web Worker + optional server Vision adapter), `POST /api/menulens/extract`, `GET /api/menulens`, `GET /api/menulens/menus/[slug]`.
- **Acceptance Criteria:**
  - Uploading a menu image without ticking the consent checkbox blocks external vision transmission; client `tesseract.js` fallback works with zero API keys.
  - Uploaded images exist only transiently in memory and are **never stored** on disk or in Supabase Storage.
  - Extracted names, descriptions, and prices pass through an editable review step (`confirmed` / `uncertain` / `unmatched`) with prompt-injection sanitization before matching.

### Phase 4 — Translation, Staff-Question Cards & Offline IndexedDB Cache

- **Deliverables:** `lib/menulens-translate.ts`, `POST /api/menulens/translate`, `lib/menulens-offline.ts`, `StaffPhraseCard.tsx`.
- **Acceptance Criteria:**
  - Selecting a dietary/allergen concern surfaces relevant `staff_phrases` in English, Hindi, and Marathi with an explicit `Pending native review` badge.
  - Curated dishes, allergen mappings, demo menus, and staff phrases cache cleanly into IndexedDB (`safargo_menulens_v1`) and resolve when offline (`navigator.onLine === false` / network disabled).
  - Neither uploaded photos nor personal allergy profiles are persisted to IndexedDB by default.

### Phase 5 — Responsive Safar Go UI & Module Activation

- **Deliverables:** `MenuLensExplorer.tsx`, `DemoMenuSelector.tsx`, `MenuUploadScanner.tsx`, `DietaryFilterBar.tsx`, `DishAnalysisCard.tsx`, `EvidenceBreakdown.tsx`, `src/app/features/menulens/page.tsx`, registry/navigation wiring.
- **Acceptance Criteria:**
  - Preserves Safar Go `#EA580C` / `#111111` / `#FAFAFA` design system, responsive mobile-first card layout, loading skeletons, empty states, and error states.
  - Zero console errors, zero regressions on `/connectivity`, `/features/powermap`, `/features/verified-care`, and `/api/health`.

### Phase 6 — Final QA, Native-Language Review Gate & Documentation

- **Deliverables:** Updated `README.md`, `docs/features.md`, `supabase/README.md`; passing `npm run lint`, `npm run typecheck`, unit tests, and `npm run build`.
- **Pre-Production Gate:** Explicitly flag that all 20 Hindi and Marathi staff phrases (`review_status = 'pending'`) require sign-off from native speakers before any real-world production deployment.
