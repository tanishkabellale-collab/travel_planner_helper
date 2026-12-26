# Travelerly — Stage 1 Official Data Report

**Fetched date:** 2026-12-26 (recorded per-file SHA-256 and timestamp in [data/raw/_manifest.json](file:///e:/Software/yes/data/raw/_manifest.json))  
**Fetcher script:** [scripts/import/fetch-official.mjs](file:///e:/Software/yes/scripts/import/fetch-official.mjs) (respects `robots.txt`, sends identifying `User-Agent`, never bypasses logins or CAPTCHAs)  
**Normalizer script:** [scripts/import/build-stage1-clean.mjs](file:///e:/Software/yes/scripts/import/build-stage1-clean.mjs)  
**Output directory:** `data/clean/` (raw snapshots in `data/raw/` and extracted PDF text in `data/raw/extracted/`)

> **Strict rule applied:** Only values confirmed directly inside a fetched official file or page are marked `verified_official`. Anything blocked by `robots.txt`, HTTP `403`/`404`, network failure, or CAPTCHA is marked `NOT OBTAINED`, `needs_verification`, or `unknown` — never filled from memory or search snippets.

---

## Summary Table

| Feature | Clean Dataset File | Fetched Rows | Verified Official | Needs Verification / Unknown | Key `NOT OBTAINED` Sources |
| --- | --- | ---: | ---: | ---: | --- |
| **#2 Women's Safety** | `data/clean/safety-official.json` | 9 helplines, 1 OSC, 0 crime rows | 8 helplines | 1 helpline (`104` fire conflict), 1 OSC | NCRB Crime in India, `data.gov.in`, `wcd.gov.in`, `missionshakti.wcd.gov.in`, MH WCD PDF |
| **#12 Payments & Forex** | `data/clean/payments-charges-official.json` | 1 LRS MD, 3 banks, 0 FX rates, 0 UPI countries | 1 LRS MD, 2 banks (HDFC, ICICI) | 1 bank (SBI), TCS rules, FX rates, UPI countries | FBIL daily rates (CAPTCHA + licence), Income Tax TCS PDF (`403`), NPCI (`robots.txt Disallow: /`), SBI Travel Card (CAPTCHA) |
| **#14 Visa & Entry** | `data/clean/visas-mea-outbound.json`, `visas-india-evisa-fees.json`, `visas-curated-official.json` | 122 MEA + 172 India e-Visa + 5 curated | 72 MEA (with remarks), 172 e-Visa, 2 curated (UK, SG) | 50 MEA (blank remarks), 3 ILP portals | `mofa.go.jp` (`403`), `france-visas.gouv.fr` (`403`), `boi.gov.in` (`404`), `u.ae` (`404`) |
| **#15 Flights & Baggage** | `data/clean/flights-rules-official.json` | 4 rule sources, 3 API providers | 3 rule sources (DGCA M4, M2, AirSewa), 2 APIs | Montreal Convention, OpenSky terms | ICAO 2024 review (`403`), MoCA Passenger Charter (`403`), OpenSky terms (`403`) |
| **#17 Travel Insurance** | `data/clean/insurance-policies-official.json` | 3 full wordings, 1 FAQ, 1 regulator portal | 3 full wordings, Bima Bharosa | 1 FAQ (HDFC ERGO) | `irdai.gov.in` (`robots.txt Disallow: /`), ICICI Lombard PDF (`403`) |

---

## #2 Women's Safety

### Sources Used
- **District Pune, Govt. of Maharashtra — Helpline Directory** (`https://pune.gov.in/en/helpline/`): HTTP 200 (136 KB)
- **Ministry of Home Affairs — ERSS 112** (`https://112.gov.in/`): HTTP 200 (1.2 KB shell)
- **myScheme / MWCD — Universalisation of Women Helpline (181)** (`https://www.myscheme.gov.in/schemes/whl`): HTTP 200 (41 KB)

### Counts, Date Range, Licence, Gaps & Conflicts
- **Rows:** 9 helplines (`8` `verified_official`, `1` `needs_verification`), 1 One Stop Centre (`needs_verification`), 0 crime statistics rows.
- **Date range:** No `published_date` printed on `pune.gov.in/en/helpline/`; fetched `2026-12-26`.
- **Licence / terms:** Government of India / Government of Maharashtra public information.
- **Conflicts spotted:** `pune.gov.in/en/helpline/` literally prints `Fire Brigade : 104` (while national fire emergency is `101` and `104` is a health helpline in several states). Flagged `needs_verification` rather than silently overwriting.
- **Gaps / NOT OBTAINED:**
  - `https://www.ncrb.gov.in/crime-in-india.html` — **NOT OBTAINED** (`fetch failed` — TLS/network timeout from this environment).
  - `https://data.gov.in/` — **NOT OBTAINED** (`HTTP 403 Forbidden`).
  - `https://wcd.gov.in/en/schemes-and-services/one-stop-centre-scheme` and `wcd.gov.in/offerings/whl-universalization-of-women-helpline` — **NOT OBTAINED** (`fetch failed`).
  - `https://missionshakti.wcd.gov.in/` — **NOT OBTAINED** (`HTTP 403 Forbidden`).
  - `https://womenchild.maharashtra.gov.in/sites/default/files/inline-files/Women_Hub_Contact_details.pdf` — **NOT OBTAINED** (`fetch failed`).
- **Safety policy note:** No crime counts are shown, no "safety score" is calculated, and no area or map is coloured safe/unsafe.

### 5 Sample Records
1. **National Emergency (ERSS) — `112`** (`verified_official`) — [112.gov.in](https://112.gov.in/)
2. **Women Helpline (WHL) — `181`** (`verified_official`) — [myscheme.gov.in/schemes/whl](https://www.myscheme.gov.in/schemes/whl)
3. **Women Helpline (Pune Police) — `1091`** (`verified_official`) — [pune.gov.in/en/helpline/](https://pune.gov.in/en/helpline/)
4. **Ambulance — `108`** (`verified_official`) — [pune.gov.in/en/helpline/](https://pune.gov.in/en/helpline/)
5. **Disaster Management Control Room — `1077`** (`verified_official`) — [pune.gov.in/en/helpline/](https://pune.gov.in/en/helpline/)

---

## #12 Payments and Forex

### Sources Used
- **RBI Master Direction — Liberalised Remittance Scheme (LRS)** (`https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=10192`): `RBI/FED/2017-18/3 FED Master Direction No. 7/2015-16`, **updated September 06, 2024**. HTTP 200 (176 KB).
- **RBI Reference Rate Archive** (`https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx`): HTTP 200 (79 KB search form only — currencies listed: `USD, GBP, EUR, JPY, AED, IDR, RUB`).
- **HDFC Bank Debit Card Fees & Charges PDF** (`https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/debit-cards/moneyback-debit-card/pdfs/15march-fees-charges.pdf`): Updated **15 Mar 2025**. HTTP 200 (145 KB, 3 pages).
- **ICICI Bank Debit Card Schedule of Charges** (`https://www.icici.bank.in/personal-banking/cards/debit-card/schedule-charges`): Includes DCC clause **effective June 21, 2026**. HTTP 200 (1.05 MB).

### Counts, Date Range, Licence, Gaps & Conflicts
- **Rows:** 1 LRS rule (`verified_official`: USD 2,50,000/FY), 3 bank schedules (`2` `verified_official`, `1` `unknown`), 0 stored FX rates, 0 stored UPI countries.
- **Conflicts between sources:**
  - **Dynamic Currency Conversion (DCC) markup differs sharply by bank and date:** HDFC Bank PDF (15 Mar 2025) lists `1% + taxes` (w.e.f. Feb 2025); ICICI Bank live page lists `3.50% + GST` (effective June 21, 2026).
  - **TCS threshold:** Search results show historical `₹7 lakh` vs revised `₹10 lakh` under Section 206C(1G), **but** the official Jan 19, 2026 Income Tax Department PDF returned `HTTP 403 Forbidden`, so TCS is left `needs_verification` with `threshold_inr: null`.
- **Gaps / NOT OBTAINED:**
  - `https://www.fbil.org.in/` — **NOT OBTAINED** (bot challenge/CAPTCHA; also commercial reuse requires a licence per FBIL terms).
  - `https://www.incometaxindia.gov.in/documents/20117/42998/Tax-Collection-at-Source-TCS_2026-01-19_06-07-07_032f98_en.pdf/...` — **NOT OBTAINED** (`HTTP 403 Forbidden`).
  - `https://www.npci.org.in/` & NPCI Circular 177A — **NOT OBTAINED** (respected `robots.txt: Disallow: /`).
  - `https://www.pib.gov.in/PressReleasePage.aspx?PRID=2115926` — **NOT OBTAINED** (`HTTP 403 Forbidden`).
  - `https://sbitravelcard.com/fees-and-limits` — **NOT OBTAINED** (CAPTCHA/bot challenge).

### 5 Sample Records
1. **RBI LRS Limit** — `USD 2,50,000` per financial year (April–March), excl. Nepal & Bhutan private visits (`verified_official`, updated 2024-09-06) — [rbi.org.in](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=10192)
2. **HDFC Standard Debit Card** — `3.5% + taxes` forex markup (`0.99%` Infiniti); `₹125 + taxes + 3.5%` Intl ATM (non-managed) / `₹110` (managed); `1% + taxes` DCC (`verified_official`, 2025-03-15) — [hdfc.bank.in PDF](https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/debit-cards/moneyback-debit-card/pdfs/15march-fees-charges.pdf)
3. **ICICI Debit Card** — `3.5%` forex markup; `₹125 + 3.5%` Intl ATM; `₹25` balance enquiry; `3.50% + GST` DCC w.e.f. 21 Jun 2026 (`verified_official`) — [icici.bank.in](https://www.icici.bank.in/personal-banking/cards/debit-card/schedule-charges)
4. **SBI Travel Card** — `Unknown` (`status: unknown`, bot challenge) — [sbitravelcard.com](https://sbitravelcard.com/fees-and-limits)
5. **NPCI UPI International countries** — `needs_verification` (`robots.txt Disallow: /`) — [npci.org.in](https://www.npci.org.in/)

---

## #14 Visa and Entry

### Sources Used
- **MEA — Visa Facility for Indian Nationals (Ordinary Passports)** (`https://www.mea.gov.in/vffin`): HTTP 200 (103 KB).
- **MHA — India e-Tourist Visa Fee PDF** (`https://indianvisaonline.gov.in/evisa/images/Etourist_fee_final.pdf`): HTTP 200 (561 KB, 4 pages).
- **MHA — India e-Business / e-Medical Fee PDF** (`https://indianvisaonline.gov.in/evisa/images/eTV_revised_fee_final.pdf`): HTTP 200 (542 KB, 4 pages).
- **UK Government — Standard Visitor Visa** (`https://www.gov.uk/standard-visitor`): HTTP 200 (151 KB, **OGL v3.0**).
- **Singapore ICA — India Visa Requirement & 96h VFTF** (`https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa_requirements/visa-detail-page/india`, `.../visa-free-transit-facility`): HTTP 200 (last updated **25 Nov 2026**).
- **Domestic ILP Portals:** [ilp.nagaland.gov.in](https://ilp.nagaland.gov.in/), [eilp.arunachal.gov.in](https://www.eilp.arunachal.gov.in/), [ilp.mizoram.gov.in](https://ilp.mizoram.gov.in/) — all HTTP 200 (flagged `needs_verification` because fee tables require interactive portal login/form selection).

### Counts, Rejected Rows, Duplicates & Conflicts
- **MEA Outbound:** `122` unique country records (`72` with remarks marked `verified_official`, `50` with blank remarks marked `unknown`), `35` duplicate rows dropped, `1` rejected row.
- **India Inbound e-Visa PDFs:** `171` e-Tourist rows (`10` rejected due to wrapped multi-line country names, `0` duplicates), `172` e-Business/Medical rows (`8` rejected, `0` duplicates) → `172` merged country records (`verified_official`).
- **Conflict spotted (caught by fetching live page!):** Search-engine snippet referenced UK 6-month Standard Visitor visa fee as `£127` (2025 Home Office table); **live `gov.uk/standard-visitor` fetched on 2026-12-26 states `£135`**. We store `£135`.
- **Gaps / NOT OBTAINED:**
  - `https://www.mofa.go.jp/j_info/visit/visa/short/india.html` — **NOT OBTAINED** (`HTTP 403 Forbidden`).
  - `https://france-visas.gouv.fr/en/web/france-visas/tourist-or-private-visit` — **NOT OBTAINED** (`HTTP 403 Forbidden`).
  - `https://boi.gov.in/` — **NOT OBTAINED** (`HTTP 404 Not Found`).
  - `https://u.ae/.../tourist-visa` — **NOT OBTAINED** (`HTTP 404 Not Found`).

### 5 Sample Records
1. **India (Ordinary) → United Kingdom (Tourism)** — `£135`, up to 6 months (`verified_official`) — [gov.uk/standard-visitor](https://www.gov.uk/standard-visitor)
2. **India (Ordinary) → Singapore (Tourism)** — Visa required, apply within 30 days; 96h VFTF for qualifying transit (`verified_official`, updated 25 Nov 2026) — [ica.gov.sg](https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa_requirements/visa-detail-page/india)
3. **India (Ordinary) → Angola** — "Visa issued for 30 days on arrival." (`verified_official`) — [mea.gov.in/vffin](https://www.mea.gov.in/vffin)
4. **USA → India (e-Tourist)** — 30d Apr–Jun `$10`, 30d Jul–Mar `$25`, 1y `$40`, 5y `$200` (`verified_official`) — [Etourist_fee_final.pdf](https://indianvisaonline.gov.in/evisa/images/Etourist_fee_final.pdf)
5. **Japan → India (e-Tourist)** — 30d Apr–Jun `$10`, 30d Jul–Mar `$25`, 1y `$25`, 5y `$25` (`verified_official`) — [Etourist_fee_final.pdf](https://indianvisaonline.gov.in/evisa/images/Etourist_fee_final.pdf)

---

## #15 Flights and Baggage

### Sources Used
- **DGCA CAR Section 3, Series M, Part IV** (Denied boarding, cancellations, delays — **Rev. 4, 25 Jan 2023; Effective 15 Feb 2023**, 8 pages): HTTP 200 (285 KB PDF).
- **DGCA CAR Section 3, Series M, Part II** (Refund of Airline Tickets, 3 pages, signed by DG Faiz Ahmed Kidwai): HTTP 200 (228 KB PDF).
- **DGCA Zero Baggage Circular** (scanned/image PDF, 3 pages — text extraction empty): HTTP 200 (1.5 MB PDF).
- **AirSewa Portal** (`https://airsewa.gov.in/`): HTTP 200 (4 KB shell).
- **Live Flight Status APIs (comparison only — not subscribed):**
  - **FlightAware AeroAPI** (`https://www.flightaware.com/commercial/aeroapi/`): HTTP 200
  - **AviationStack** (`https://aviationstack.com/pricing`): HTTP 200
  - **OpenSky Network REST docs** (`https://openskynetwork.github.io/opensky-api/rest.html`): HTTP 200

### Conflicts & Gaps
- **Internal PDF date discrepancy (DGCA Part II):** Page 1 reads `DATED 22 May, 2008`, pages 2–3 header reads `Feb, 2019`, and the body includes the newer `48-hour look-in option` and `24-hour free name correction` signed by **Faiz Ahmed Kidwai**. Flagged in `source_meta.dgca_m2.note` for human verification against the latest DGCA portal amendment date.
- **NOT OBTAINED:**
  - `https://www.icao.int/secretariat/legal/Pages/2024-Review-of-Limits-of-Liability.aspx` — **NOT OBTAINED** (`HTTP 403 Forbidden`). Montreal Convention baggage limit (`1,519 SDR` cited in search results) is flagged `needs_verification` in the UI until fetched directly.
  - `https://www.civilaviation.gov.in/en/passenger-charter-rights` — **NOT OBTAINED** (`HTTP 403 Forbidden`).
  - `https://opensky-network.org/about/terms-of-use` — **NOT OBTAINED** (`HTTP 403 Forbidden`).

### 5 Sample Records
1. **Denied boarding (involuntary, alt flight 1–24h):** `200%` of one-way basic fare + fuel, max `₹10,000` (CAR M4 Para 3.2.2(a)) — [DGCA PDF](https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=we1PSlOuQhYdHcwKKrm7ew%3D%3D)
2. **Cancellation (<24h notice, block time >2h):** Full refund + `₹10,000` or basic+fuel, whichever is less (CAR M4 Para 3.3.2(c)) — [DGCA PDF](https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=we1PSlOuQhYdHcwKKrm7ew%3D%3D)
3. **Ticket refund (credit card):** Within `7 days` (CAR M2 Para 3(a)) — [DGCA M2 PDF](https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=NEYrfyUarqXt9W7QigEe3Q%3D%3D&baseLocale=en_US)
4. **48-hour look-in option:** Cancel/amend without penalty within 48h of booking when departure is ≥5d domestic / ≥15d international direct on airline site (CAR M2 Para 3(e)) — [DGCA M2 PDF](https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=NEYrfyUarqXt9W7QigEe3Q%3D%3D&baseLocale=en_US)
5. **AviationStack API:** Free `100 req/mo` non-commercial; Basic `$49.99/mo` (`10,000 req`), Pro `$149.99/mo` (`50,000 req`), Business `$499.99/mo` (`250,000 req`) — [aviationstack.com/pricing](https://aviationstack.com/pricing)

---

## #17 Travel Insurance

### Sources Used
- **Tata AIG Travel Insurance – International (v5.6.3, 2026-03-06)** — UIN `TATTIOP25040V042425`, IRDAI Reg `108`, 46 pages: HTTP 200 (5.55 MB PDF).
- **Bajaj General Insurance (formerly Bajaj Allianz) Travel Ace (International)** — UIN `BAJTIOP24008V022324`, IRDAI Reg `113`, 78 pages: HTTP 200 (4.99 MB PDF).
- **Go Digit General Insurance — Digit Happy Traveller Plan** — UIN `GODTIOP24172V012324`, 75 pages: HTTP 200 (5.28 MB PDF).
- **HDFC ERGO Travel Insurance FAQs PDF** (14 pages — supplementary only, NOT a full policy wording): HTTP 200 (233 KB PDF).
- **IRDAI Bima Bharosa Portal** (`https://bimabharosa.irdai.gov.in/`): HTTP 200 (69 KB).

### Conflicts & Gaps
- **Free-look period conflict across policy versions:** Tata AIG (`30 days`, annual multi-trip) and Go Digit (`30 days`, ≥1 year policy prior to trip) reflect the 30-day rule; Bajaj Travel Ace PDF (`2023-24` UIN) prints `15 days` for annual multi-trip. Highlighted honestly in the comparison table!
- **NOT OBTAINED:**
  - `https://irdai.gov.in/` — **NOT OBTAINED** (respected `robots.txt: Disallow: /`).
  - `https://www.icicilombard.com/.../international-travel-insurance-policy-wording.pdf` — **NOT OBTAINED** (`HTTP 403 Forbidden`).
- **No premiums, rankings, recommendations, or sales** are stored or shown.

### 5 Sample Records
1. **Tata AIG International (`TATTIOP25040V042425`):** PED lookback `36 months`; Free-look `30 days` (AMT); Bima Bharosa escalation listed — [PDF](https://www.tataaig.com/s3/tata_aig_travel_insurance_international_policy_wording_v5_6_3_2026_compressed_6624bca1ef.pdf)
2. **Bajaj General Travel Ace (`BAJTIOP24008V022324`):** Optional PED cover with sub-limits; Free-look `15 days` (AMT, 2023-24 wording); Toll-free `1800 209 5858` — [PDF](https://www.bajajallianz.com/download-documents/travel-insurance/Travel-Ace/Travel-Ace-Policy-Wordings.pdf)
3. **Go Digit Happy Traveller (`GODTIOP24172V012324`):** PED lookback `36 months`; Free-look `30 days` (≥1 yr); Hospitalization notice within `7 days` — [PDF](https://www.godigit.com/content/dam/godigit/directportal/en/downloads/travel/policy-wordings-digit-happy-traveller-plan.pdf)
4. **HDFC ERGO Travel FAQs:** Supplementary FAQ only (`needs_verification`) — [PDF](https://www.hdfcergo.com/documents/downloads/policywordings/TravelInsurance.pdf)
5. **IRDAI Bima Bharosa Portal:** Grievance escalation portal (`verified_official`) — [bimabharosa.irdai.gov.in](https://bimabharosa.irdai.gov.in/)

---

## Refresh Schedule (enforced in `src/lib/jobs/stale-facts.ts`)
- **Daily (1 day):** Foreign exchange reference rates
- **30 days:** Visa & entry rules, flight & baggage rules, bank/forex charges, travel insurance policy wordings
- **30 / 90 / 180 days (existing Phase 3):** WiFi & charging (`30d`), doctors (`90d`), accessibility (`180d`)
- **Annual (365 days):** Recorded crime statistics (when a new annual NCRB report is published)
