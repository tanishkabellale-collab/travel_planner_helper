# Travelerly — Project Map

A quick guide for the four student maintainers showing where everything lives and what is real vs demo vs disabled.

## Directory Layout

```text
travelerly/
├── src/
│   ├── app/              # Next.js App Router pages & /api/* route handlers
│   ├── components/       # Shell (nav/sidebar), Dusk UI primitives, OfficialSourceBar
│   ├── features/         # Feature UI modules (home 3D, explore, visas, flights, money, insurance, safety, admin)
│   ├── lib/              # Core logic: db repositories, flights/rules.ts, official-data/loader.ts, stale-facts.ts, ml/
│   └── themes/           # Per-state theme configs
├── data/
│   ├── clean/            # Normalized JSON datasets (tracked, loaded by src/lib/official-data/loader.ts)
│   └── raw/
│       ├── _manifest.json # SHA-256 & HTTP status audit for every Stage 1 fetch (tracked)
│       ├── _failed/       # Local blocked/403/404/CAPTCHA dumps kept for audit (gitignored)
│       └── extracted/     # Local extracted PDF text (gitignored)
├── scripts/
│   ├── mark-stale-facts.mjs
│   └── import/
│       ├── fetch-official.mjs
│       ├── build-stage1-clean.mjs
│       ├── import-osm-pune.mjs
│       ├── import-datagov-hospitals.mjs
│       ├── manifests/    # stage1-targets.json & stage1-batch*.json
│       └── cache/        # Raw Overpass OSM caches (local)
├── ml/
│   ├── registry.json     # Single on/off gate for Models 1–9
│   ├── common/           # Deterministic emergency keyword override & cross-split dedup
│   ├── data/             # to_label.csv template for Model 2
│   ├── rule_search/      # Model 8 (ENABLED) — 96 real official passages + E5 search
│   ├── query_classifier/ # Model 2 (OFF) — TF-IDF baseline + MuRIL Colab notebook
│   ├── flight_delay_risk/# Model 1 (OFF) — provenance gate + pre-departure leakage stripper
│   ├── airline_trend_forecast/ # Model 3 (OFF) — lag_1 / lag_12 baselines
│   ├── policy_clause_classifier/ # Model 4 (OFF) — 75 unlabelled clauses from 3/8 PDFs
│   ├── report_triage/    # Model 5 (OFF) — data & model cards
│   ├── spam_abuse_filter/# Model 6 (OFF) — data & model cards
│   ├── currency_note_recognition/ # Model 7 (OFF) — data & model cards
│   ├── document_ocr/     # Model 9 (OFF) — on-device OCR cards
│   ├── service/main.py   # Shared FastAPI service (loads only enabled=true models)
│   └── tests/test_ml.py  # Pytest suite (7/7 passing)
├── supabase/
│   ├── migrations/       # 0001..0004 SQL migrations
│   └── seed.sql          # Matches all 8 DEMO_PLACES
├── tests/
│   ├── unit/             # Vitest unit tests (13 files, 53/53 passing)
│   └── e2e/              # Playwright E2E tests
└── docs/
    ├── AUDIT.md          # Codebase audit
    ├── DATA_REPORT.md    # Stage 1 official-source audit & NOT OBTAINED list
    ├── DESIGN.md         # Dusk design system & 3D scene spec
    ├── CREDITS.md        # Third-party & Wikimedia attributions
    ├── DEPLOYMENT.md     # Production & backup guide
    ├── SECURITY_REVIEW.md
    ├── samples/          # Small API response samples (OSM / Wikimedia)
    └── specs/            # Original project spec PDFs (local, untracked)
```

## What Is Safe to Edit vs Keep Untouched
- **Add new verified official facts:** fetch with `scripts/import/fetch-official.mjs` → normalize in `scripts/import/build-stage1-clean.mjs` → commit `data/clean/*.json` + `data/raw/_manifest.json`.
- **Enable an ML model:** only flip `enabled: true` in `ml/registry.json` after real licensed data, provenance checks, and human test sets beat the baseline.
- **Never commit:** `.env.local`, raw 30 MB PDFs in `data/raw/`, `docs/specs/*.pdf`, or `__pycache__/`.
