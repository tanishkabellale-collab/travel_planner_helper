# Travelerly ML — Flight Data Provenance Card (`ml/DATA_CARD.md`)

**Date checked:** 2026-12-26  
**Status:** **NO per-flight model trained.**

| Candidate Dataset | URL | Licence | Flight-Level Delays? | Provenance Result |
| --- | --- | --- | --- | --- |
| Kaggle `indian-flight-delay-datasets` (`leofire123`) | https://www.kaggle.com/datasets/leofire123/indian-flight-delay-datasets | Listed as CC0 (not independently verified) | Claimed | **NOT OBTAINED** — Kaggle requires user login/API token. Origin/collector NOT verified; do not train per-flight predictor until provenance checks pass. |
| `Vonter/india-aviation-traffic` (GitHub) | https://github.com/Vonter/india-aviation-traffic | **ODbL-1.0** (verified via GitHub API, updated `2026-12-05`) | **No** (passenger, freight, mail traffic volume by carrier & city-pair only) | **Verified DGCA source**, but does NOT contain flight delay or cancellation rates. Useful only as traffic-volume context. |
| `data.gov.in` flight schedules | https://data.gov.in/ | Govt. Open Data | Unknown | **NOT OBTAINED** (`HTTP 403 Forbidden` from this environment). |

## Decision (per specification)
Because flight-level delay data has **not** passed provenance verification, **Model 1 (`flight_delay_risk`) is NOT trained on invented or unverified data and stays `enabled: false`.**

If Kaggle flight-level data later fails provenance checks (unverifiable flight numbers, unrealistic distributions, or synthetic generation artifacts), **do NOT train a per-flight predictor**. Instead, obtain official DGCA monthly delay/cancellation reports and run **Model 3 (`airline_trend_forecast`)**, labelled clearly as monthly airline estimates with their data period.
