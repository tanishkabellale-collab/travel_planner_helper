# Integration Audit: Features `#2`, `#12`, `#14`, `#15`, `#17`

**Mode:** Phase 0 + Phase 1 (investigate only — zero code changes in `features-integration`).  
**Worktree:** `e:\Software\travel-integration` (branch `features-integration` from `origin/main` @ `f6c97981fe58f494eff25e27eb944686612d378a`).  
**Backup pushed:** `origin/models` @ `efc8639ad15217606b907cce662b274eb24b01c4` (`origin/main` and `origin/travelerly-app` untouched).  
**Claim labels:** `VERIFIED` (directly read or executed), `INFERRED` (reasoned from code/logs, not directly executed), `UNKNOWN` (not checked / blocked).

---

## Phase 0 Baseline (`origin/main` @ `f6c9798`)

### Commits Since `f233244` on `origin/main` (`VERIFIED`)

- `f6c9798` (`2026-12-27 00:12 +0530`, Tanishka Bellale) — `feat: refine Maharashtra UI, enlarge logo, remove fort trail section` (does NOT touch `#2`, `#12`, `#14`, `#15`, or `#17`).
- `f233244` (`2026-12-26 23:43 +0530`, Tanishka Bellale) — **already integrated all 5 of our Stage 1/2 features** into `origin/main` as isolated Safar Go modules (`women-safety`, `currency-helper`, `visa-checker`, `flight-assist`, `travel-insurance`).

### Project Rules & Guardrails Read (`VERIFIED`)

- `docs/IMPLEMENTATION_RULES.md`: Protect `#1, #3, #4, #5, #6`; zero cross-feature imports under `src/features/`; additive migrations only (`008+`; current are `202612250001..0007`); reuse `AppShell`, `PageContainer`, `PageHeader`, `Badge`, `Button`, `Card`, `ErrorBoundary`, `StateViews`; explicit provenance labels; no fake safety/fee/visa claims; phase gate approval required.
- `docs/development-guide.md`: `strict: true`, `noUncheckedIndexedAccess: true`, `@/*` alias, Biome (`biome.json`), `apiSuccess`/`apiError` helpers.
- `package.json`: Next `^16.5.3`, React `^19.3.1`, Leaflet `^1.9.4`, `tesseract.js` `^7.0.0`, `@supabase/ssr` `^0.12.7`, `@supabase/supabase-js` `^2.121.0`, `@biomejs/biome` `^2.6.12`. **No `"test"` script and no test runner package (`vitest`/`tsx`) installed.**

### Baseline Commands Run on `e:\Software\travel-integration` (`VERIFIED`)

| Check                    | Command                                      | Exit | Notes                                                                                                                                                             |
| ------------------------ | -------------------------------------------- | ---: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Install                  | `npm install` (Node `v22.24.0`)              |  `0` | 85 packages added, `0` vulnerabilities                                                                                                                            |
| Type check               | `npm run typecheck` (`tsc --noEmit`)         |  `0` | Clean pass                                                                                                                                                        |
| Lint (full)              | `npm run lint` (`biome check .`)             |  `1` | Fails on **Windows CRLF (`␍`) formatting** diffs across checked-out files                                                                                         |
| Lint (`src/` rules only) | `biome check --formatter-enabled=false src`  |  `0` | **0 lint errors across 213 files in `src/`**                                                                                                                      |
| Tests (11 `*.test.ts`)   | `node --test --experimental-strip-types ...` |  `1` | All 11 fail to load under bare Node (`ERR_MODULE_NOT_FOUND` on extensionless `../index` and `@/lib` alias). No test runner (`tsx`/`vitest`) is in `package.json`. |
| Production build         | `npm run build` (`next build`)               |  `0` | Next.js `16.5.3` Turbopack, **41 routes** built cleanly                                                                                                           |

---

## Phase 1: Feature Maps (`origin/main` @ `f6c9798`)

Every path below is `VERIFIED` on disk inside `e:\Software\travel-integration`:

1. **#2 Women-First Safety**
   - Route: `src/app/features/women-safety/page.tsx` (uses `AppShell`, `PageContainer`, `PageHeader`, `ErrorBoundary`, `LoadingState`)
   - Component: `src/features/women-safety/components/WomenSafetyExplorer.tsx` (`389` lines, `"use client"`), `SafetySourceBanner.tsx`
   - Logic: `src/features/women-safety/lib/safety-freshness.ts`
   - Data: `src/features/women-safety/data/safety-data-raw.ts` (`139` lines — exact copy of our Stage 1 JSON) + `safety-official-data.ts`
   - Sources: `112.gov.in`, `myscheme.gov.in/schemes/whl`, `pune.gov.in/en/helpline/`, MH WCD PDF, `ncrb.gov.in`

2. **#12 Currency & Payment Helper**
   - Route: `src/app/features/currency-helper/page.tsx`
   - Component: `src/features/currency-helper/components/CurrencyHelperExplorer.tsx` (`450` lines, `"use client"`), `PaymentSourceBanner.tsx`
   - Logic: `src/features/currency-helper/lib/payment-freshness.ts`
   - Data: `src/features/currency-helper/data/payments-data-raw.ts` (`118` lines — exact copy of our Stage 1 JSON) + `payments-official-data.ts`
   - Sources: RBI LRS MD `id=10192`, RBI Reference Rate Archive, HDFC debit card PDF (`2025-03-15`), ICICI debit card schedule (`2026-06-21`), SBI Travel Card URL, ITD TCS PDF (`2026-01-19`), NPCI URL

3. **#14 Visa & Entry Requirements**
   - Route: `src/app/features/visa-checker/page.tsx` (+ legacy redirect `src/app/features/visa-entry/page.tsx`)
   - Component: `src/features/visa-checker/components/VisaCheckerExplorer.tsx` (`439` lines, `"use client"`), `VisaSourceBanner.tsx`
   - Logic: `src/features/visa-checker/lib/visa-lookup.ts` (`512` lines), `visa-freshness.ts`, **`visa-lookup.test.ts`** (`188` lines, `node:test`)
   - Data: `visas-curated-data.ts` (`4,984 B`), `visas-mea-data.ts` (`88,735 B`, `122` rows), `visas-evisa-data.ts` (`138,857 B`, `172` rows), `visas-official-data.ts`
   - Sources: `mea.gov.in/vffin`, `indianvisaonline.gov.in/evisa/images/{Etourist_fee_final,eTV_revised_fee_final}.pdf`, `gov.uk/standard-visitor`, `ica.gov.sg`, `ilp.nagaland.gov.in`, `eilp.arunachal.gov.in`, `ilp.mizoram.gov.in`

4. **#15 Flight & Baggage Assist**
   - Route: `src/app/features/flight-assist/page.tsx`
   - Component: `src/features/flight-assist/components/FlightAssistExplorer.tsx` (`489` lines, `"use client"`), `FlightSourceBanner.tsx`
   - Logic: `src/features/flight-assist/lib/flight-rules.ts` (`790` lines), `flight-freshness.ts`, **`flight-rules.test.ts`** (`387` lines, `node:test`)
   - Data: `src/features/flight-assist/data/flights-official-data.ts` (`56` lines)
   - Sources: DGCA CAR Section 3 Series M Part IV PDF (`Rev. 4, 2023-01-25`), Part II PDF, `airsewa.gov.in`, `icao.int` (Montreal Convention, `needs_verification`)

5. **#17 Travel Insurance**
   - Route: `src/app/features/travel-insurance/page.tsx`
   - Component: `src/features/travel-insurance/components/TravelInsuranceExplorer.tsx` (`309` lines, `"use client"`), `InsuranceSourceBanner.tsx`
   - Logic: `src/features/travel-insurance/lib/insurance-freshness.ts`
   - Data: `src/features/travel-insurance/data/insurance-data-raw.ts` (`122` lines — exact copy of our Stage 1 JSON) + `insurance-official-data.ts`
   - Sources: Tata AIG (`TATTIOP25040V042425`), Bajaj General (`BAJTIOP24008V022324`), Go Digit (`GODTIOP24172V012324`), HDFC ERGO FAQ PDF, `bimabharosa.irdai.gov.in`, `irdai.gov.in`

---

## `origin/main` vs Local `models` (`efc8639`) Comparison (`VERIFIED`)

| Feature           | `origin/main` (SaferGo)                                                                                                                                                                                                                                                                 | Local `models` (`efc8639`)                                                                                                                   | Who Is Better & Why                                                                                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **#2 Safety**     | Exact Stage 1 copy (`5,668 B`), `localStorage` key `safargo_trusted_contacts`, clean UI, **no** all-India `1930`/`1363`/`139`/`102`/`101`, **leaks `"Travelerly"` (`safety-data-raw.ts:132`)** and `HTTP 403`/`NOT OBTAINED` (`3` hits)                                                 | All-India helpline grid added, Pune separated, DPDP clear-all button; still has duplicate `112/181/1091/1098/108` and literal backticks      | **Base = theirs**, fix copy/brand leak & add non-duplicate all-India helplines (`1930`, `1363`, `139`, `102`, `101`).                                                    |
| **#12 Currency**  | Exact Stage 1 copy (`6,018 B`), **`8` raw scraper error strings** (`CAPTCHA`, `robots.txt`, `HTTP 403`, `NOT OBTAINED`), **NO live FX**, **`AED` in dropdown (`CurrencyHelperExplorer.tsx:14`) with no live rate**                                                                      | Live `GET /api/fx` (Frankfurter ECB, 6h cache, `open.er-api.com` fallback), Refresh button; still omits `AED` from Frankfurter filter        | **Base = theirs**, port `GET /api/fx` (with `AED` fetched via `open.er-api.com` fallback!) and scrub developer strings.                                                  |
| **#14 Visas**     | **Superior logic & tests** (`visa-lookup.ts`, `visa-lookup.test.ts`): HTML entity decoding (`&rsquo;`), Bangladesh missing-fee handling, URL query sync, input validation. **Downside:** `visas-evisa-data.ts` (`139 KB`) + `visas-mea-data.ts` (`89 KB`) imported into `"use client"`! | Has MIT `passport-index` (`39,402` pairs, `912 KB`) secondary fallback — **but** leaked `891 KB` into client bundle                          | **Keep theirs** (`visa-lookup.ts`). Optionally add **server-only** `GET /api/visas` if we add MIT fallback or shrink client JS.                                          |
| **#15 Flights**   | **Superior logic & tests** (`flight-rules.ts` `790` lines, `flight-rules.test.ts` `387` lines, URL query sync, validation). No DGCA OTP panel.                                                                                                                                          | Has **real DGCA daily OTP summary** (`7,768` obs, `2021-07-29 → 2026-09-20`, `ODbL-1.0`) + Model 3 (`Ridge` MAE `4.811` vs `5.009` baseline) | **Keep theirs**, port **only** `dgca-otp-summary.json` as an optional historical OTP panel (plain English, no `"Model 3"`/`"Ridge MAE"` jargon, properly scaled chart!). |
| **#17 Insurance** | Exact Stage 1 copy (`6,546 B`, `3` full PDFs + FAQ + Bima Bharosa), `1` `robots.txt` string                                                                                                                                                                                             | Same `3` displayed + **2 extra local PDFs** fetched (`SBI General`, `Reliance Schengen` — not yet parsed into comparison table!)             | **Keep theirs**, parse SBI General + Reliance PDFs in Phase 2 to expand from `3 → 5` real insurer wordings.                                                              |

---

## Live Official Source Verification (`VERIFIED` on `2026-12-27`)

- **#2 Safety (11 checked):** `112.gov.in` HTTP `200` MATCH; `pune.gov.in` `100`, `1091`, `108`, `1098`, `1077`, `1800-1030-222`, and **fire `104`** all HTTP `200` MATCH (`104` confirmed printed on official site, conflicts with national `101`); `myscheme.gov.in/schemes/whl` HTTP `200` **`MATCH: false`** (JS-rendered shell — raw HTML does not verify `181`); MH WCD OSC PDF & NCRB: `ERR: fetch failed` (`UNKNOWN`).
- **#12 Payments (8 checked):** RBI LRS `2,50,000` & `September 06, 2024` HTTP `200` MATCH; ICICI `3.5%`, `125`, `June 21, 2026` HTTP `200` MATCH; HDFC PDF HTTP `200` (binary PDF, text previously extracted); SBI Travel Card HTTP **`500`** (was CAPTCHA earlier); **`ITD TCS PDF 2026` returned HTTP `200` today!** (`UNKNOWN` contents until parsed — major Phase 2 unlock!).
- **#14 Visas (10 checked):** UK `£135` & `6 months` HTTP `200` MATCH; SG `30 days` & VFTF `25 Nov 2026` HTTP `200` MATCH; MEA `Angola` & `USD 100` HTTP `200` MATCH; Nagaland ILP & Arunachal e-ILP HTTP `200` MATCH; Mizoram ILP HTTP `200` (JS shell); India e-Tourist PDF HTTP `200`.
- **#15 Flights & #17 Insurance (9 checked):** DGCA M4 PDF, DGCA M2 PDF, AirSewa, Tata AIG PDF, Bajaj PDF, Go Digit PDF, HDFC ERGO FAQ PDF all HTTP `200`; Bima Bharosa HTTP `200` MATCH; ICAO 2024 Montreal Convention HTTP **`403`** (`UNKNOWN` / `needs_verification`).

---

## Problems Ranked by Harm to a Traveller (`VERIFIED` in `origin/main`)

1. **Wrong/stale brand & developer error leaks inside consumer UI (`High` UX/trust harm):**
   - `src/features/women-safety/data/safety-data-raw.ts:132` says **`"Travelerly never computes a safety score"`** inside SaferGo.
   - `payments-data-raw.ts` has **`8`** scraper error strings (`CAPTCHA/bot challenge`, `robots.txt Disallow: /`, `HTTP 403 Forbidden`, `NOT OBTAINED`); `safety-data-raw.ts` has **`3`**; `insurance-data-raw.ts` has **`1`**.
2. **Missing live FX & `AED` gap (`High` money harm):**
   - `CurrencyHelperExplorer.tsx` has **no live FX API** (`liveFx: false`) — every traveller must look up exchange rates manually, and `AED` (`CurrencyHelperExplorer.tsx:14`) isn't returned by Frankfurter ECB.
3. **Fire Brigade `104` vs `101` ambiguity + incomplete all-India helplines (`High` safety harm):**
   - `safety-data-raw.ts:74-78` lists `104` (confirmed printed on `pune.gov.in`, conflicts with national `101`), and `WomenSafetyExplorer.tsx` omits national `1930` (cyber fraud), `1363` (tourist), `139` (railways), `102` (maternal ambulance), and `101` (fire). Also `myscheme.gov.in/schemes/whl` HTML alone does not show `181` (JS-rendered).
4. **No runnable unit test command in `package.json` (`Medium` regression harm):**
   - `11` `*.test.ts` files exist (`flight-rules.test.ts`, `visa-lookup.test.ts`, etc.), **none** can run via `npm test` without adding `tsx`/`vitest` or a loader.
5. **Large static visa data sent to browser (`Medium` mobile-data harm):**
   - `visas-evisa-data.ts` (`139 KB`) + `visas-mea-data.ts` (`89 KB`) = **`228 KB`** raw TypeScript imported into `"use client"` `VisaCheckerExplorer.tsx`.
6. **MEA `85/122` unknown `entry_type` rows (`Medium` completeness harm):**
   - `50` rows are genuinely blank on `mea.gov.in/vffin`; others need official embassy links or clean `"Not available on MEA — check official embassy"` wording.
7. **TCS PDF (`2026-01-19`) is now reachable (`HTTP 200`) but `threshold_inr` is still `null` (`Medium` accuracy gap).**
8. **CRLF line-ending mismatch makes `npm run lint` (`biome check .`) fail (`Low` DX harm):**
   - `0` real lint errors in `src/` — strictly Windows `CRLF` vs Biome `LF`.
9. **Missing `DGCA OTP` historical data & `2` extra insurer PDFs (`Low` feature depth gap).**

---

## Recommendations Per Item (Phase 2 Plan — Awaiting Your OK)

| Item                                                                                                                                                                                                           | Decision                         | Target Files                                                                            | Risk                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------- |
| `#2` Brand leak (`"Travelerly"`), scraper strings, duplicate `112` risk, add `1930/1363/139/102/101`, clarify `104 vs 101`                                                                                     | **Fix theirs**                   | `src/features/women-safety/data/safety-data-raw.ts`, `WomenSafetyExplorer.tsx`          | Low (isolated to `#2`)       |
| `#12` Port live `/api/fx` (Frankfurter ECB + `open.er-api.com` for `AED`!) + scrub `8` scraper strings + parse newly reachable **ITD TCS 2026 PDF**                                                            | **Fix theirs + port `/api/fx`**  | `src/app/api/fx/route.ts` (new), `src/features/currency-helper/**`                      | Low                          |
| `#14` Keep `visa-lookup.ts` & `visa-lookup.test.ts`; optionally move `visas-evisa-data.ts` & `visas-mea-data.ts` behind server route `GET /api/visas` + fix clean `"Not available"` wording for blank MEA rows | **Keep theirs, thin fix**        | `src/features/visa-checker/**`, optional `src/app/api/visas/route.ts`                   | Low–Medium                   |
| `#15` Keep `flight-rules.ts` & `flight-rules.test.ts`; optionally add historical DGCA OTP card (plain English, properly scaled `40–100%` chart, data period shown)                                             | **Keep theirs + port data JSON** | `src/features/flight-assist/data/dgca-otp-summary.ts` (new), `FlightAssistExplorer.tsx` | Low                          |
| `#17` Keep `TravelInsuranceExplorer.tsx`; scrub `robots.txt` string; parse **SBI General** + **Reliance Schengen** PDFs (`3 → 5` wordings)                                                                     | **Fix theirs**                   | `src/features/travel-insurance/data/insurance-data-raw.ts`                              | Low                          |
| Shared `package.json` / Biome CRLF                                                                                                                                                                             | **Ask first**                    | `package.json` (do NOT add test runner without OK), `.gitattributes`                    | Shared file — needs owner OK |

---

## Self-Challenge: What I Did NOT Check & What Could Be Wrong

- **What I did NOT check:**
  - Did **not** run Playwright screenshots inside `e:\Software\travel-integration` (`origin/main` UI was not visually inspected at `375px`/`1440px` yet).
  - Did **not** execute the `11` `node:test` suites (`flight-rules.test.ts`, `visa-lookup.test.ts`, etc.) because no TS loader (`tsx`) is installed in the worktree (`package.json` has none — and I did not install anything without your OK).
  - Did **not** download or read the newly `HTTP 200` `ITD TCS PDF 2026` yet (no edits/downloads in Phase 1).
  - Did **not** verify live Supabase RLS, Auth, or `origin/main`'s `#1/#3/#4/#5/#6` modules.
  - Did **not** verify the PDF bytes of DGCA M2/M4, HDFC, Tata AIG, Bajaj, or Go Digit again in this turn (re-checked `HTTP 200` reachability only; content extraction happened earlier in `e:\Software\yes\data\raw\extracted/`).
- **Which conclusion could be wrong:**
  - Calling `myscheme.gov.in/schemes/whl` `"MATCH: false"` only proves raw HTML lacks `"181"` — the rendered page likely shows `181` via client JS.
  - `ITD TCS PDF 2026` returning `HTTP 200` might still serve an HTML challenge/block page instead of a real PDF — verify `content-type: application/pdf` before trusting it!
  - `biome check` failing on CRLF might pass cleanly on Linux/macOS CI or with `git config core.autocrlf=input`.

---

**STOP — Waiting for your explicit OK on which Phase 2 items to implement (and whether I may run `npx tsx` temporarily or add a test script to `package.json`).**

---

## Phase 2 & Phase 3 Final Results (`features-integration`, `2026-12-27`)

### Verified Live Official Unlocks Added

- **Montreal Convention 1999 (Article 22(2), 2024 review):** Verified `HTTP 200` from official Canadian Transportation Agency page (`https://otc-cta.gc.ca/eng/limits-liability-passengers-and-goods`): **`1,519 SDR`** baggage cap (effective `28 Dec 2024`), **`6,303 SDR`** passenger delay cap (Article 22(1)). Scrubbed raw `"HTTP 403"` text from `flight-rules.ts`.
- **SBI Multi-Currency Foreign Travel Card:** Verified `HTTP 200` official PDF (`https://www.sbitravelcard.com/media/227771/fees-limits.pdf`, read directly via page image): **`3%`** cross-currency fee (+ GST), per-currency ATM fees (`US$1.75 / £1.25 / €1.50 / SG$2.00 / AU$2.50 / CA$2.50 / AED 6.50`), initial load/cash-out `INR 100`, reload `INR 50`.
- **ITD TCS 2026 PDF:** Verified `HTTP 200` (`Section 206C(1G)`): `threshold_inr: 1000000`.
- **Live `/api/fx` (`2026-12-27`):** Verified live cold (`cache_hit: false`) + cached (`cache_hit: true`) responses on production `next start`: all 10 currencies returned incl. **`AED: 25.3088`**, `USD: 92.8936`, `EUR: 99.3542`, attribution `"ECB reference rates via Frankfurter; AED by Exchange Rate API"`.
- **Server-side `/api/visas`:** Added `GET /api/visas` + SSR initial props + `AbortController` client fetching. **Important root-cause finding for Tanishka:** `src/features/registry.ts:10` imports `visaCheckerFeature` from `./visa-checker` (whose barrel `index.ts` re-exports `visas-official-data.ts`), so Turbopack still ships `259 KB` (`0gpmt2d2-mo2a.js`) to the client via `registry.ts`. Shared file `src/features/registry.ts` was left untouched per boundary rules; moving `visaCheckerFeature` into a tiny `meta.ts` removes ~228 KB from every page in the app.

### Headless Chromium Playwright UAT (Production Build, `1440×900` & `375×812`)

- **All 10 checks passed:** `HTTP 200`, **0 console errors**, **0 failed requests**, **0 forbidden strings** (`Travelerly`, `CAPTCHA`, `robots.txt`, `HTTP 403`, `NOT OBTAINED`, `Model 3`, `Ridge MAE`), **0 horizontal overflow** at both `1440px` and `375px` (caught & fixed long badge overflow `438px → 375px` on `/features/visa-checker` mobile!).
- Confirmed live rendering of: `#2` (`104`, `1930`), `#12` (`AED`, `10 lakh`, live rate), `#15` (`Indigo` + 4 active carriers OTP card), `#17` (all 5 insurers named incl. `SBI General` and `Reliance General`).

### Phase 3 Optional ML Package (`ml/` — All Default OFF)

- Strictly includes **only** the 3 existing reproducible models (all `enabled: false` by default, separate from Next.js):
  - `airline_trend_forecast`: reproduced `Ridge` MAE **`4.811` pp** vs last-month `5.009` pp & YoY `8.742` pp (`ODbL-1.0`).
  - `spam_abuse_filter`: reproduced `LinearSVC` macro-F1 **`0.9453`** (`EN 0.9449`, `HI 0.9456`, dummy `0.3359`, `OpenRAIL++`). **English & Hindi Devanagari ONLY — NO Hinglish claim.**
  - `rule_search`: pretrained `intfloat/multilingual-e5-small` (`MIT`), `PROVISIONAL_AWAITING_HUMAN_QUESTIONS` (`Recall@3: null`).
- `python -m pytest ml/tests/test_ml.py -q`: **5/5 passed**.
