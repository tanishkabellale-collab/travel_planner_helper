# Handoff Note for Tanishka Bellale — Branch `dhruv-upgrades`

## 1. Zero Extra Env Keys Required
All 6 pages in this branch reuse your existing `@/lib/supabase/server` (`getCurrentUser()`) and `src/lib/env.ts` (`NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
When you pull/merge `dhruv-upgrades` into your environment with Supabase already configured, **it automatically picks up your existing keys** — no new keys or API secrets needed.

- **No `.env` or secret files were committed** on `dhruv-upgrades`.
- `/api/fx` uses live keyless public reference rates (Frankfurter ECB + ExchangeRate-API Open Access with attribution + 6h cache + stale fallback).
- `/api/visas`, `/api/flights/rights`, `/api/insurance/policies`, `/api/safety/helplines`, and `/api/openapi-dhruv` require **zero external keys**.

## 2. One Additive Supabase Migration to Run (Optional Until Sync UI Is Enabled)
```sql
supabase/migrations/202612300001_trusted_contacts_and_source_checks.sql
```
- Creates `public.user_trusted_contacts` (strict `auth.uid() = user_id` RLS; `anon` has **zero** access).
- Creates `public.official_source_checks` (public read-only `SELECT`; no client writes).
- Safe and idempotent (`CREATE TABLE IF NOT EXISTS`, `DROP POLICY IF EXISTS`). Does **not** alter or delete any existing teammate table.

## 3. Scope — Strictly Dhruv's 5 Features + Shared Helpers
No teammate feature modules (`#1, #3, #4, #5, #6, #7, #8, #9, #10, #11, #13, #16, #18, #19, #20`) were edited.

| Feature / Area | What Was Added |
|---|---|
| **#2 Women-First Safety** | 16 unique helplines (incl. Kerala `1515`, UP `1090`), state filter pills, SMS/WhatsApp SOS draft, printable safety card, JSON backup/import for trusted contacts, mobile thumb-zone `112 / 181` bar, `GET /api/safety/helplines?scope=&state=` |
| **#12 Currency & Payments** | 11 PIB-verified UPI countries, HDFC/ICICI/SBI card fee comparison (+18% GST toggle), interactive Section 206C(1G) TCS estimator (`₹10,00,000/FY` threshold), adjustable DCC trap estimator, quick amount presets, offline FX snapshot fallback, `stale: true` cache fallback on `/api/fx` |
| **#14 Visa & Entry** | Searchable country/nationality filter, quick-pick chips, progress bar, copy summary, share URL, print checklist, clearer `"Blank on MEA table"` vs `"Uncategorized MEA remark"` wording, auto-caching for offline kit (`0` dataset leak into client chunks) |
| **#15 Flight & Baggage** | Verified domestic baggage cap **Rs. 20,000** (cargo **Rs. 350/kg**) from Lok Sabha Unstarred Q. No. 3446 (12 Mar 2026), international **1,519 SDR** cap (noting `1,131 SDR` lag), low-sample DGCA OTP warning bars, Nodal Officer / AirSewa **complaint letter generator**, `GET /api/flights/rights` |
| **#17 Travel Insurance** | Expanded **5 → 9** official Indian insurer PDFs/CIS (added Niva Bupa `TravelAssure`, Star Health CIS, New India `Overseas Travel Ease`, Chola MS `Global Travel Insurance`), clause filter chips, search by insurer/UIN, 2-policy side-by-side comparison, `GET /api/insurance/policies?q=&status=` |
| **Offline PWA & Print** | `/features/my-travel-kit` printable pocket kit, `src/app/manifest.ts` (`/manifest.webmanifest`), scoped `public/sw.js` (caches only these 6 routes + 5 read-only APIs), OpenGraph SEO metadata, OpenAPI 3.1 spec at `GET /api/openapi-dhruv`, scoped CI workflow `.github/workflows/dhruv-features-ci.yml`, weekly source monitor `.github/workflows/official-sources-check.yml` |

## 4. Merge / Review Note (Check Before Merging into `main`)
Two shared files received small, additive changes:
- `src/app/globals.css` — scoped `@media print` block at the bottom (zero screen impact).
- `public/sw.js` & `src/app/manifest.ts` — new files (confirm no conflict if teammates added another SW/manifest).

## 5. Verification Already Passed (`Node v22.24.0`, commit `df3fafa`)
- `scripts/import/validate-safety-data.mjs` — `16/16` unique, `0` duplicates, `0` invalid URLs
- `npm run typecheck` — exit `0`
- `biome check --formatter-enabled=false src` — `324` files, `0` errors
- Unit tests (`tsx --test`, 36 files) — **`154 / 154` PASS**
- `npm run build` (Next.js 16.5.3 Turbopack) — exit `0` (**62 routes** + `/manifest.webmanifest`)
- Visa bundle leak check — `0` hits in `.next/static/chunks/*.js`
- Playwright UAT (`360×800`, `375×812`, `1440×900`, print emulation, offline SW reload, APIs) — all checks passed
