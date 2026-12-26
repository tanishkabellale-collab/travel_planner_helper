# Travelerly — Hostile Senior Review

**Scope:** Review only. Zero source changes made, zero packages installed, nothing pushed, no live database touched.  
**Reviewed state:** local branch `models` @ `cf0ca5a` vs `origin/travelerly-app` @ `4674f68` vs `origin/main` @ `c39f73e`.  
**Visual proof:** 16 screenshots saved in `docs/review/` (`1440-*.png`, `390-*.png`).

---

## 1. Verdict & Scores

This repository is an over-scoped prototype pretending to be a finished platform. Half the UI is still broken from an incomplete light-to-dark migration — `/explore` literally hides 22 of 24 cards in a black void and renders invisible white-on-white filter chips (`docs/review/1440-explore.png`). The 3D Home background costs **915 KB** of `three.js` to draw an almost pitch-black blob (`docs/review/1440-home.png`), while **891 KB** of a 199×199 visa matrix leaks into the client bundle of unrelated pages. The live ML rule search times out at `4s` and returns HTTP `503` on every cold call, and developer error logs (`CAPTCHA`, `HTTP 403`, `robots.txt`, `Model 3`, `Ridge MAE`) are dumped straight into user-facing screens. It has real official data underneath, but right now it would lose both a tired traveller and a strict examiner inside 30 seconds.

| Dimension | Score | Reason |
| --- | ---: | --- |
| **Product** | **4 / 10** | Strong core idea (source + date + status) and real DGCA/GOV.UK/ECB data, ruined by broken `/explore`, leaked dev jargon, empty `to_label.csv`, missing `AED`, and two unrelated apps sharing one repo (`main` vs `travelerly-app`). |
| **Design** | **3 / 10** | Unfinished Dusk migration causes white-on-white invisible chips and a 2,000 px empty black void on `/explore`; flat zero-scale OTP bars on `/transport/flights`; unreadable dark 3D scene on `390px` Home; `26` tiny `<12px` text nodes on `/transport/flights`; dual active sidebar highlights on `/trips/documents`. |
| **Data** | **6 / 10** | 10/10 spot-checked live URLs return HTTP `200` and match claimed values; DGCA OTP (`7,768` rows) and `textdetox` (`9,863` rows) are real. Penalised heavily for `85/122` MEA rows having `entry_type: "unknown"`, `0` crime rows, `0` UPI countries, `null` TCS, `data/raw/` missing from Git, and broken `file:///e:/` links in `docs/DATA_REPORT.md`. |
| **Code** | **4 / 10** | Passes `tsc`, `eslint`, `vitest` (`55/55`), `pytest` (`7/7`), and `next build`, yet ships two completely unused dependencies (`animejs`, `@react-three/drei`), three ~1 MB client JS chunks, legacy `--cream`/`--ink` CSS token names mapped to dark hexes, 6 files over 18 KB, and `src/app/layout.tsx` dependent on live Google Fonts. |
| **Security** | **5 / 10** | `npm audit` shows `0` vulnerabilities, no secrets in Git history, server-only FastAPI proxy, and working `112` deterministic override. Penalised for missing `Content-Security-Policy` and `HSTS` in `next.config.ts`, `9` API routes lacking rate limits (incl. `/api/admin/places/[id]`, `/api/admin/reports`, `/api/fx`), unvalidated query params in `GET /api/admin/reports`, and `btn.innerHTML` in `src/features/places/place-map.tsx:108`. |
| **ML** | **4 / 10** | Honest gating (`registry.json`) and zero fake accuracy numbers are rare positives; Model 3 (`Ridge` MAE `4.811` vs `5.009`) and Model 6 (`LinearSVC` `0.9453` EN+HI) are real on local `cf0ca5a`. Penalised because `origin/travelerly-app` (`4674f68`) has **0** trained models, **7 of 9** models are folders/templates/untrained locally, Model 8 is enabled with `0` human benchmark questions and **times out to `503` live**, and Model 6 lacks Hinglish evaluation. |
| **Demo Readiness** | **3 / 10** | `/explore` visibly breaks, `/api/ml/rules-search` returns `503` in `4,865 ms`, running `uvicorn` returns `404` on `/v1/flights/otp` (stale process), `AED` has no live FX rate, Supabase is **never connected / NOT VERIFIED**, and local loads take `3.2–8.0 s` on desktop. |

---

## 2. Check of the 8 Outside GitHub Claims

| # | Outside Claim | Verdict | Proof |
| --- | --- | --- | --- |
| 1 | `main` and `travelerly-app` share no git history; `main` is SaferGo claiming `#2, #12, #14, #15, #17` | **HALF TRUE / HALF DISPROVED** | `git merge-base origin/main HEAD` exits **`1`** (zero shared history). `origin/main` IS **SaferGo** (`188` files, Leaflet, `tesseract.js`, Biome). **However**, `origin/main`'s `docs/features.md` and `README.md` implement **#1 Connectivity (`WiFi`), #3 PowerMap (`Charging`), #4 VerifiedCareFinder (`Doctors`), #5 MenuLens (`OCR`), #6 LocalPicks** — NOT `#2, #12, #14, #15, #17`. It **does** duplicate `travelerly-app`'s `/wifi`, `/charging`, `/doctors`, `/food/menu`, and `/explore/local-picks`. |
| 2 | None of the models needing training is trained; `to_label.csv` has 0 data rows; Rule search enabled without eval — does it run in UI? | **TRUE on GitHub, PARTIAL locally; Rule search FAILS live** | `ml/data/to_label.csv` has **1 non-comment line** (the header only = **0 data rows**). On `origin/travelerly-app` (`4674f68`), **0** models are trained. On local `cf0ca5a` (unpushed), Models 3 & 6 are trained (`eval.json` present). Model 8 (`rule_search`) is `enabled: true` with `question_count: 0` (`ml/rule_search/eval_recall3.json`), AND live `POST http://localhost:3000/api/ml/rules-search` returned **`HTTP 503`** in **`4,865 ms`** (`ML search service is unreachable`) because of the `4s` timeout in `src/app/api/ml/rules-search/route.ts:69`. |
| 3 | MEA visa file has 122 rows and 85 have `entry_type: "unknown"` | **CONFIRMED** | Node inspection of `data/clean/visas-mea-outbound.json`: `total: 122`, `unknown: 85` (`69.7%`), `e_visa: 22`, `visa_on_arrival: 11`, `visa_free: 3`, `embassy_visa: 1`. `50` rows have blank remarks (`status: "unknown"`). Users selecting any of those 50 countries see *"Remarks blank or not specified in MEA table (Unknown)"* + generic boilerplate. |
| 4 | No exchange rates, UPI countries, or crime rows obtained | **CONFIRMED in static files** (`FX` live only on unpushed `cf0ca5a`) | `payments-charges-official.json`: `currency_pairs: 0`, `upi_global.countries: []`, `tcs.threshold_inr: null`. `safety-official.json`: `crime_statistics.rows: []`. On local `cf0ca5a`, `GET /api/fx` now returns live ECB rates (`EUR 99.3542`, `GBP 118.6718`, date `2026-12-24`) — **except `AED` is filtered out**. |
| 5 | `data/raw` holds only a manifest, so no one can re-verify values | **CONFIRMED** | `git ls-files data/raw` returns **only `data/raw/_manifest.json`**. Raw PDFs/HTML exist only on this laptop (gitignored in `.gitignore:32-35`). Anyone cloning GitHub cannot audit the raw bytes without re-fetching — and 17 URLs already returned 403/404/CAPTCHA. |
| 6 | `docs/DATA_REPORT.md` links to local `e:/` paths broken on GitHub | **CONFIRMED** | `3` occurrences of `file:///e:/...` found in `docs/DATA_REPORT.md`. |
| 7 | Only `ghats-scene.tsx` uses 3D; what happens to other state themes? | **CONFIRMED — fake theming** | `src/features/home/ghats-scene.tsx:327` hardcodes `<SahyadriHillFort />` and identical noise mountains for **every** state theme. Switching to Rajasthan, Kerala, or Himachal only swaps `skyTop`, `skyBottom`, `fogColor`, `sunColor`, `terrainFar`, and `terrainNear` hexes. There is no Hawa Mahal, camel, houseboat, palms, snow peaks, or snowfall. |
| 8 | Build downloads Google Fonts and fails where blocked | **CONFIRMED** | `src/app/layout.tsx:2` imports `Cormorant_Garamond` and `Mukta` from `next/font/google`. Offline/firewalled CI or lab builds fail at compile time. |

### `origin/main` (SaferGo) vs `travelerly-app` Comparison (No Merge Performed)
| Area | `origin/main` (SaferGo) | `travelerly-app` (`models`) | Better / Keep |
| --- | --- | --- | --- |
| **Stack** | Next 16.5, React 19.3, **Leaflet**, **Biome**, **Tesseract.js** | Next 16.5, React 19.3, **MapLibre GL**, **ESLint**, **Three.js** | **Conflict:** two map libraries, two linters. Pick **one** map stack & **one** linter. |
| **#1 WiFi / #3 Charging / #4 Doctors / #5 MenuLens / #6 LocalPicks** | Dedicated tables, APIs, Tesseract.js OCR, 6-factor LocalPicks scoring (`188` files) | Lighter demo/OSM versions inside shared `places` repo | **SaferGo (`main`)** is deeper on these 5 teammate modules — **do not duplicate them here**. |
| **#2 Safety / #12 Forex / #14 Visas / #15 Flights / #17 Insurance** | **Not built** | Built with real DGCA, GOV.UK, ICA, RBI, HDFC/ICICI, ECB FX, 3+2 insurer PDFs | **`travelerly-app`** owns these 5 exclusively. |
| **What would be lost in a blind merge** | Biome config, Leaflet PostGIS RPCs, Tesseract.js MenuLens, 6-factor LocalPicks | Stage 1/2 official datasets, DGCA rule engine, `ml/` service, Dusk UI, `/emergency` SW | Never force-merge unrelated histories. **Safe integration:** keep `main` as SaferGo base, copy **only** `#2, #12, #14, #15, #17` feature folders + `data/clean/` + `ml/` + `src/app/api/fx` + `src/app/api/ml` via a clean PR cherry-pick into dedicated routes. |

---

## 3. The 10 Worst Problems (Worst First)

1. **`/explore` is visually broken — invisible chips & 2,000 px empty black void**
   - **Proof:** `docs/review/1440-explore.png`. Filter chips below `"Filter by known facts"` render white-on-white; only 2 of `"24 places found"` are visible above a massive empty black void before `"Travelerly Assistant — Coming soon"`.
   - **Who it hurts:** Every traveller trying to find a doctor, WiFi, or ramp; any examiner opening `/explore`.
   - **Fix:** Replace legacy light-mode chip styles with Dusk tokens; remove `whileInView` `opacity: 0` gating on place cards (or render visible by default).
   - **Effort:** 1–2 hours.

2. **`/api/ml/rules-search` fails live with HTTP `503` (4.8 s timeout) & stale `uvicorn` returns `404`**
   - **Proof:** Live test output — `POST /api/ml/rules-search` returned **`503`** in **`4,865 ms`** (`"ML search service is unreachable"`). `GET http://127.0.0.1:8000/v1/flights/otp` returned **`404`** (stale `uvicorn` process). `src/app/api/ml/rules-search/route.ts:69` sets `AbortSignal.timeout(4000)`, shorter than `multilingual-e5-small` cold load.
   - **Who it hurts:** Users typing into the search bar on `/trips/documents`, `/transport/flights`, and `/trips/insurance`.
   - **Fix:** Pre-warm E5 embeddings at FastAPI startup (`lifespan`), restart `uvicorn`, and raise proxy timeout or fall back to fast local BM25/keyword search over `corpus.json` when FastAPI is unavailable.
   - **Effort:** 2–4 hours.

3. **Client JS bloat: 3 chunks ~1 MB each — `891 KB` visa matrix leaked into unrelated pages**
   - **Proof:** `.next/static/chunks/`: `2hcdew9ywjnql.js` = **`1,004.2 KB`** (`maplibre-gl`), `1s4e2suks258h.js` = **`915.4 KB`** (`three`), `32-695kw0fanf.js` = **`890.8 KB`** (`visas-passport-index.json`, imported by `src/lib/official-data/loader.ts` which `"use client"` pages like `/safety` and `/money/fees` import). Plus `public/maplibre/maplibre-gl-worker.mjs` = `506.8 KB`.
   - **Who it hurts:** Tired travellers on cheap Android phones over mobile data; cold load on `/explore` took **`7,977 ms`**, `/` took **`6,713 ms`**, `/trips/documents` took **`6,198 ms`** locally.
   - **Fix:** Move `PASSPORT_INDEX` behind a server API (`GET /api/visas?from=&to=`); split `loader.ts` per feature; replace 915 KB `three.js` hero with a crisp static WebP/SVG scene.
   - **Effort:** 4–6 hours.

4. **Developer jargon, scraper errors, and literal backticks leaked into consumer UI**
   - **Proof:** `docs/review/1440-flights.png` (`"All-India DGCA Airline On-Time Performance (Model 3)"`, `"Ridge MAE 4.811 pp (beats baseline 5.009 pp)"`, `"multilingual E5 embeddings"`), `docs/review/1440-fees.png` (`"CAPTCHA/bot challenge"`, `"npci.org.in robots.txt has Disallow: /"`, `"HTTP 403"`), `docs/review/1440-safety.png` (`"HTTP 403 Forbidden"`, literal `` `localStorage` `` backticks in body copy!).
   - **Who it hurts:** Every real traveller and examiner — looks unprofessional and confusing.
   - **Fix:** Rewrite all UI copy in plain traveller English; move scraper status/MAE metrics into `docs/` and `ml/` cards only.
   - **Effort:** 2 hours.

5. **Fake 3D state theming & unreadable dark mobile hero**
   - **Proof:** `src/features/home/ghats-scene.tsx:327` hardcodes `<SahyadriHillFort />` for all states. `docs/review/1440-home.png` and `docs/review/390-home.png` are nearly pitch black — the fort is barely visible, yet the page downloads `915 KB` of `three.js`. Hero card shows `"Door width: Unknown · WiFi download speed: Unknown"`.
   - **Who it hurts:** First-time visitors deciding in 5 seconds whether the site is real.
   - **Fix:** Drop `three.js` (or ship real lightweight art/photos with bright Dusk contrast) and feature a complete record on the hero card.
   - **Effort:** 4–8 hours.

6. **Duplicate helplines & conflicting `104` Fire number on `/safety`**
   - **Proof:** `docs/review/1440-safety.png` prints `112` **4 times** (header + hero + All-India + Pune), and duplicates `181`, `1091`, `1098`, `108`. Also `pune.gov.in` literally says `Fire Brigade: 104` (verified live `HTTP 200`), contradicting national `101`.
   - **Who it hurts:** A panicked user on a small phone scrolling through duplicate cards.
   - **Fix:** Deduplicate Pune list to Pune-only extras (`1077`, `1800-1030-222`) and add a clear warning note on `104` vs `101`.
   - **Effort:** 1 hour.

7. **Two unrelated apps in one GitHub repo (`origin/main` vs `travelerly-app`)**
   - **Proof:** `git merge-base origin/main HEAD` exits `1`.
   - **Who it hurts:** All 4 teammates trying to submit a single coherent product; examiner cloning `main` sees SaferGo without `#2, #12, #14, #15, #17`, while cloning `travelerly-app` sees an unmerged copy.
   - **Fix:** Agree on one base repo (`main`), archive/port only `#2, #12, #14, #15, #17` + `data/clean` + `ml/` into it via PR.
   - **Effort:** 1 day (coordinated across 4 people).

8. **Broken active sidebar state, flat OTP bars, tiny `<12px` text, missing `AED`**
   - **Proof:** `docs/review/1440-visas.png` highlights **both** `My Trips` AND `Documents`. `docs/review/1440-flights.png` renders flat gold rectangles scaled `0–100%` with **26 `<12px` text nodes**. `src/app/api/fx/route.ts:32` excludes `AED` from Frankfurter, leaving UAE travellers without a live rate. `390-flights.png` truncates search placeholder (`"...cancelled 4 ho"`).
   - **Who it hurts:** Mobile & international travellers; examiners checking visual polish & WCAG readability.
   - **Fix:** Use exact/longest-prefix nav matching, scale OTP bars `40–100%` with axis labels, bump all text `>= 12px`, fetch `AED` via `open.er-api.com` fallback.
   - **Effort:** 2 hours.

9. **No live Supabase verification, missing API rate limits, missing CSP/HSTS**
   - **Proof:** No `.env.local` exists (Supabase RLS `NOT VERIFIED`). API matrix audit: `9/20` routes lack `checkRateLimit` (including `/api/admin/places/[id]`, `/api/admin/reports`, `/api/admin/reports/[id]`, `/api/fx`, `/api/me/export`, `/api/me`, `/api/me/saved/[placeId]`). `GET /api/admin/reports` lacks Zod query validation. `next.config.ts` has no `Content-Security-Policy` or `Strict-Transport-Security`.
   - **Who it hurts:** Production security posture and any live examiner testing auth/RLS.
   - **Fix:** Connect a staging Supabase project, run RLS tests, add rate limits + Zod on remaining routes, add CSP & HSTS headers.
   - **Effort:** 1–2 days.

10. **ML claims exceed reality (`7/9` untrained, `to_label.csv` empty, Hinglish untested, `data/raw` missing from Git)**
    - **Proof:** `ml/data/to_label.csv` has **0 data rows**; `ml/rule_search/eval_questions_template.csv` has **0 questions**; `docs/DATA_REPORT.md` has `3` broken `file:///e:/` links; `git ls-files data/raw` has only `_manifest.json`. `Model 6` lacks Hinglish testing.
    - **Who it hurts:** Viva credibility — an examiner asking *"show your training data and test accuracy"* will immediately expose empty CSV templates.
    - **Fix:** Populate `to_label.csv` + `eval_questions_template.csv` with human-written rows, test Hinglish for Model 6, push `cf0ca5a`, fix GitHub links in `docs/DATA_REPORT.md`.
    - **Effort:** 2–4 days (team labelling).

---

## 4. Delete List (Safe Dead Weight to Remove)

| Item | Proof | Why Delete |
| --- | --- | --- |
| `animejs` (`4.5.0`) in `package.json:26` | `git grep animejs src/` = **0 hits** | Completely unused dependency |
| `@react-three/drei` (`10.7.9`) in `package.json:22` | `git grep @react-three/drei src/` = **0 hits** | Completely unused dependency |
| `docs/PROGRESS.md` | 1-line stub pointing to root `PROGRESS.md` | Redundant duplicate |
| `three` + `@react-three/fiber` + `src/features/home/ghats-scene.tsx` *(replace)* | `915 KB` client chunk for barely visible dark silhouettes | Massive cheap-phone penalty with minimal visual payoff |
| Duplicate Pune cards (`112, 181, 1091, 1098, 108`) inside `/safety` | `docs/review/1440-safety.png` | Redundant noise on an emergency page |
| Teammate-duplicated routes (`/wifi`, `/charging`, `/doctors`, `/food/menu`, `/explore/local-picks`) *after* merging with `origin/main` | Overlap with SaferGo | Eliminate dual maintenance |

---

## 5. Fix Plan (Split Across 4 People)

- **This week (blockers):**
  - *Person A (Frontend / UI):* Fix `/explore` white-on-white chips & invisible cards, fix sidebar dual-active highlight, replace `112` duplicates & backticks on `/safety`, remove `<12px` text, strip dev jargon (`Model 3`, `CAPTCHA`, `HTTP 403`, `E5 embeddings`) from all consumer UIs.
  - *Person B (Perf / API):* Move `PASSPORT_INDEX` (`891 KB`) to server route `GET /api/visas`, fix `AED` live FX fallback, fix `/api/ml/rules-search` `4s` cold-start timeout & pre-warm E5, add local font fallback (`next/font/local`) so offline builds pass.
  - *Person C (Security / DB):* Connect staging Supabase, run migrations `0001–0004` + RLS permission tests, add `checkRateLimit` + Zod to remaining admin/me routes, add CSP & HSTS in `next.config.ts`.
  - *Person D (Git / Docs):* Plan clean integration of `#2, #12, #14, #15, #17` into `origin/main` (SaferGo), fix `file:///e:/` links in `docs/DATA_REPORT.md`, remove unused `animejs` & `@react-three/drei`.
- **Next week (ML & real data):**
  - All 4 students label `ml/data/to_label.csv` (`>=300/class` train, `>=40/class` human test) + 100 human questions for `eval_search.py` Recall@3 + Hinglish test set for Model 6.
  - Fetch 3 more official insurer PDFs (5/8 → 8/8) for Model 4, download manually the 5 blocked Stage 1 PDFs (Income Tax TCS, ICAO 1,519 SDR, NPCI UPI list, SBI Travel Card, NCRB / MH WCD OSC).
- **Later:**
  - Replace `ghats-scene.tsx` 3D with real lightweight state art/photography; train Model 2 on Colab MuRIL & Model 7 MobileNetV3 on Colab GPU; run Lighthouse mobile audit & real Android device test.

---

## 6. Full Inventory Table

| Category | Item | Status | Proof | Keep / Fix / Delete |
| --- | --- | --- | --- | --- |
| **Routes** | `/` (Home 3D) | PARTIAL | `1440-home.png` (`6,713 ms`, `915 KB` 3D, dark silhouette, stub temple card) | **Fix** (drop heavy 3D) |
| **Routes** | `/explore` | **BROKEN** | `1440-explore.png` (white-on-white chips, 22/24 cards hidden in black void, `7,977 ms`) | **Fix** |
| **Routes** | `/trips/documents` (`#14`) | PARTIAL | `1440-visas.png` (dual sidebar active highlight, `891 KB` client JSON, `85/122` MEA unknown) | **Fix** |
| **Routes** | `/transport/flights` (`#15`) | PARTIAL | `1440-flights.png` (good DGCA engine, flat spark bars, `26` `<12px` nodes, `"Model 3"` jargon, search `503`) | **Fix** |
| **Routes** | `/money/fees` (`#12`) | PARTIAL | `1440-fees.png` (live ECB FX works, missing `AED`, raw CAPTCHA/robots text leaked) | **Fix** |
| **Routes** | `/trips/insurance` (`#17`) | WORKING* | `3` insurers compared cleanly, `5/8` PDFs local, search bar hits `503` | **Fix** (search + copy) |
| **Routes** | `/safety` (`#2`) | PARTIAL | `1440-safety.png` (duplicate `112/181/1091/1098/108`, raw HTTP 403 text, literal backticks) | **Fix** |
| **Routes** | `/emergency` | **WORKING** | `1440-emergency.png`, `390-emergency.png`, `0` tinyText, `0` console errs | **Keep** |
| **Routes** | `/wifi`, `/charging`, `/doctors`, `/food/menu`, `/explore/local-picks` | PARTIAL | Duplicated by stronger SaferGo implementations on `origin/main` | **Delete after merge** |
| **Routes** | `/admin`, `/login`, `/profile`, `/trips`, `/report`, `/privacy`, `/credits`, `/accessibility`, `/helplines`, `/language`, `/reviews`, `/assistant`, `/feedback`, `/transport`, `/money/trip-cost`, `/money/fair-prices`, `/trips/calendar`, `/explore/crowds`, `/places/[id]` | NOT VERIFIED visually in this pass | Built clean in Next.js (`41` routes) | **Audit next** |
| **Routes** | `/companions` | DISABLED | Feature flag OFF (`ENABLE_COMPANIONS`) | **Keep OFF** |
| **APIs** | `GET /api/fx` | PARTIAL | Live `200`, `2,995 ms` cold, omits `AED` (`route.ts:32`), no rate limit | **Fix** |
| **APIs** | `POST /api/ml/rules-search` | **BROKEN** | Returns `503` in `4,865 ms` (4s timeout kills E5 cold start) | **Fix** |
| **APIs** | `19` other `/api/*` routes | PARTIAL | `9/20` missing `checkRateLimit`; `GET /api/admin/reports` missing Zod query check | **Fix** |
| **DB / Migrations** | `0001..0004` + `seed.sql` | NOT VERIFIED live | No Supabase `.env.local` in workspace | **Test on staging** |
| **Datasets** | `dgca-otp-summary.json` | **WORKING** | `7,768` obs, `2021-07-29 → 2026-09-20`, verified live | **Keep** |
| **Datasets** | `visas-passport-index.json` | PARTIAL | `39,402` MIT pairs, leaked `891 KB` into client bundle | **Move server-side** |
| **Datasets** | `visas-mea-outbound.json` | PARTIAL | `85/122` `entry_type: "unknown"`, `50` blank remarks | **Fix / supplement** |
| **Datasets** | `visas-india-evisa-fees.json` | PARTIAL | `172` rows, ~`10` wrapped PDF rows rejected (incl. USA) | **Fix parser** |
| **Datasets** | `payments-charges-official.json` | PARTIAL | HDFC/ICICI verified; SBI/TCS/UPI empty | **Supplement** |
| **Datasets** | `safety-official.json` | PARTIAL | `8` verified helplines; `0` NCRB rows; `1` unverified OSC; fire `104` conflict | **Supplement** |
| **ML Models** | Model 3 (`airline_trend_forecast`) | **WORKING** (local) | Trained `Ridge` MAE `4.811` vs `5.009` baseline; stale `uvicorn` returned `404` | **Keep & restart** |
| **ML Models** | Model 6 (`spam_abuse_filter`) | PARTIAL (local) | Trained `LinearSVC` `0.9453` macro-F1 (EN `0.9449`, HI `0.9456`); Hinglish untested | **Audit Hinglish** |
| **ML Models** | Model 8 (`rule_search`) | **BROKEN live** | `96` passages, `0` human eval questions, `503` timeout in UI | **Fix warm load** |
| **ML Models** | Models 1, 2, 4, 5, 7, 9 | **DOCS/SCAFFOLD ONLY** | `0` trained weights; `to_label.csv` has `0` rows | **Label or trim** |
| **Deps** | `animejs`, `@react-three/drei` | **DEAD** | Zero imports in `src/` | **Delete** |
| **Deps** | `three`, `@react-three/fiber` | PARTIAL (bloat) | `915 KB` client chunk for single dark fort scene | **Delete / replace** |
| **Themes** | `maharashtra`, `rajasthan`, `kerala`, `himachal`, `default` | **FAKE (3D)** | Only hex colours change; always renders `<SahyadriHillFort />` | **Fix or simplify** |
| **Images** | `aga-khan-palace.webp`, `shaniwar-wada.webp` | **WORKING** | `127 KB` / `258 KB`, CC BY-SA credited | **Keep** |
| **Tests** | `55` Vitest + `7` pytest | **WORKING** | Real assertions; gaps in E2E coverage for Stage 2 + live Supabase RLS | **Expand** |
| **Docs** | `docs/DATA_REPORT.md` | PARTIAL | `3` broken `file:///e:/` links on GitHub | **Fix links** |
| **Docs** | `docs/PROGRESS.md` | DEAD | 1-line stub pointing to root `PROGRESS.md` | **Delete** |

---

## 7. Viva — 20 Hardest Examiner Questions (and Which We Cannot Answer Today)

1. Why do `main` and `travelerly-app` have zero common git history? *(Can explain; needs merge plan.)*
2. **Where is your Supabase RLS proof against a real database?** *(CANNOT answer — never connected.)*
3. Why is `/explore` showing 2 cards and a black void when it says "24 places found"? *(Known bug — unfixed.)*
4. **Why is `visas-passport-index.json` (891 KB) downloaded by a user visiting `/safety`?** *(Known bug — unfixed.)*
5. Why does your live rule-search bar return `503` in production testing? *(Known timeout bug — unfixed.)*
6. **What is Model 8's Recall@3 on 100 human questions?** *(CANNOT answer — `0` questions collected.)*
7. **What is Model 2 (MuRIL)'s F1 on English, Hindi, Marathi, and Hinglish?** *(CANNOT answer — `0` training rows.)*
8. **How do we know `textdetox` Model 6 does not falsely flag Hinglish safety reports?** *(CANNOT answer — Hinglish untested.)*
9. Why are 7 of 9 ML models only folders, templates, or markdown cards? *(Honest scoping answer; examiners still push back.)*
10. **What is the current TCS threshold and UPI International country list?** *(CANNOT answer from fetched official sources — `403`/`robots.txt`.)*
11. **What is the updated Montreal Convention baggage SDR cap in an official ICAO PDF?** *(CANNOT answer from fetched PDF — `403`.)*
12. Why does switching to Kerala or Rajasthan in the 3D scene still show a Sahyadri hill fort? *(Known fake theming.)*
13. Why does your app ship `915 KB` of `three.js` for a dark background on a cheap phone? *(Cannot defend.)*
14. **Can anyone cloning GitHub re-verify `data/clean/` against raw PDFs?** *(NO — `data/raw/` binaries are gitignored.)*
15. Why are `85 of 122` MEA visa rows labelled `"unknown"`? *(MEA table leaves cells blank / non-standard wording.)*
16. **Why is Pune's Fire Brigade listed as `104` on `/safety` instead of `101`?** *(Official `pune.gov.in` literally prints `104`; needs human confirmation.)*
17. **What happens if Google Fonts is blocked during `next build`?** *(Build fails.)*
18. Why are `animejs` and `@react-three/drei` still in `package.json`? *(Leftover dead deps.)*
19. Why does `/api/fx` advertise `AED` in the dropdown when Frankfurter omits it? *(Bug in `route.ts:32`.)*
20. **How did you measure frame rate on a mid-range Android phone?** *(CANNOT answer — `NOT VERIFIED`.)*

---

## 8. What Could Not Be Verified (`NOT VERIFIED`)
- **Live Supabase Postgres/PostGIS, Auth, RLS, Storage, and account deletion** (no `.env.local` or credentials).
- **Offline `next build` without Google Fonts** (network enabled in this environment).
- **Real Android phone FPS, memory, and battery impact** of `three.js` + `maplibre-gl`.
- **Blocked official primary documents** (`incometaxindia.gov.in` TCS PDF, `icao.int` 2024 Montreal Convention, `npci.org.in`, `irdai.gov.in`, `sbitravelcard.com`, `ncrb.gov.in`, `data.gov.in`, `wcd.gov.in`, `mofa.go.jp`, `france-visas.gouv.fr`).
- **Playwright screenshots of the other ~19 secondary routes** (`/admin`, `/trips`, `/accessibility`, `/food/menu`, `/reviews`, etc.) and **fresh E2E run** (`tests/e2e/`).
- **Lighthouse mobile score and axe-core scan** (not installed/run in this read-only pass).
- **Re-running `next build` after the visual audit** (skipped so running dev server `.next` stays untouched; previous build passed `41/41` routes).

**No code was changed. Waiting for your instructions on which items to fix first.**
