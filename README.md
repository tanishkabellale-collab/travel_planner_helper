# Travelerly — Verified Travel Help for India

Verified, local travel help for India. Every place and rule shows its **facts**, **source link**, **last-checked date**, and **status** (`Verified` / `Official source`, `Needs verification`, or `Unknown`).

> **Current status (branch `models` / `origin/travelerly-app`):**
> - **App & UI:** Phases 1–7 implemented, Dusk design system + Maharashtra 3D WebGL Home scene, `/credits`, `/privacy`, offline `/emergency`, `/helplines`, `/language` (service worker v2).
> - **Official Stage 1/2 Data & Tools:** `#14` Visa & Entry (`/trips/documents`), `#15` Flights & Baggage DGCA rules (`/transport/flights`), `#12` Payments, Forex & Card Fees (`/money/fees`), `#17` Travel Insurance wording comparison (`/trips/insurance`), `#2` Women's Safety (`/safety`).
> - **ML (`ml/`):** 9-model gated registry (`ml/registry.json`). Only **Model 8** (`rule_search`, `intfloat/multilingual-e5-small` over 96 official passages) is enabled; Models 1–7 & 9 remain safely OFF pending licensed/human-labelled datasets. Deterministic **112** emergency keyword override is always ON.
> - **Database:** Runs out of the box in **Demo mode** (zero keys required, 8 demo + 16 real OSM Pune places). Supabase is **NOT connected / NOT VERIFIED** in this environment.

---

## Requirements

- **Node.js 22 LTS** (see `.nvmrc`; avoid Node 26 + npm `11.19.0` due to an upstream npm `minipass-sized` bug).
- **Python 3.12** (optional — only needed for `ml/` scripts, `pytest`, and the local FastAPI rule-search service).
- **Supabase** (optional — Postgres + PostGIS + Auth + RLS for persistent production mode).

---

## Quick Start (Demo Mode — No Keys Required)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional — run the local ML FastAPI service (loads only enabled `rule_search` + `112` override):

```bash
python -m uvicorn ml.service.main:app --host 127.0.0.1 --port 8000
```

Set `ML_SERVICE_URL=http://127.0.0.1:8000` in `.env.local` so `/api/ml/rules-search` proxies to it (the browser never calls FastAPI directly).

---

## Commands & Checks

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local Next.js dev server |
| `npm run typecheck` | TypeScript strict check (`tsc --noEmit`) |
| `npm run lint` | ESLint check |
| `npm run test` | Vitest unit tests (`tests/unit/`) |
| `npm run build` | Production Next.js build |
| `npm run test:e2e` | Playwright E2E tests (`tests/e2e/`) |
| `python -m pytest ml/tests/test_ml.py -v` | Python ML guardrails, dedup, leakage, FastAPI tests |

---

## Repository Structure

See [`docs/PROJECT_MAP.md`](docs/PROJECT_MAP.md) for the full folder guide.

- `src/app/` — Next.js App Router pages and API route handlers
- `src/features/` — Feature modules (`places`, `admin`, `home`, `visas`, `flights`, `money`, `insurance`, `safety`, etc.)
- `src/components/` — Shared layout shell, Dusk UI primitives, `OfficialSourceBar`, badges, error boundaries
- `src/lib/` — Repository interface (`demo` / `supabase`), official data loaders, DGCA rule engine, rate limiter, stale-fact thresholds, emergency keyword override
- `src/themes/` — State theme configs (Maharashtra, Rajasthan, Kerala, Himachal, default)
- `data/clean/` — Normalized Stage 1 official JSON datasets (tracked)
- `data/raw/` — Fetch manifest (`_manifest.json`, tracked) + gitignored raw official PDFs/HTML (`_failed/` holds blocked/403/404 attempts)
- `scripts/import/` — Official-source fetchers, OSM Pune importer, `manifests/` (batch lists), `cache/` (local raw OSM cache)
- `ml/` — Python ML/DL registry, Wave 1–3 cards/scripts, Colab notebook, FastAPI service (`ml/service/`), and `ml/tests/`
- `supabase/` — SQL migrations (`0001`–`0004`) and `seed.sql`
- `tests/` — Vitest unit tests (`tests/unit/`) and Playwright E2E tests (`tests/e2e/`)
- `docs/` — `AUDIT.md`, `DATA_REPORT.md`, `DESIGN.md`, `CREDITS.md`, `DEPLOYMENT.md`, `SECURITY_REVIEW.md`, `PROJECT_MAP.md`, `samples/`, and local untracked `specs/` PDFs

---

## Supabase Setup (Optional Persistent Mode)

1. Create a free Supabase project (region: South Asia / Mumbai) and copy `.env.example` to `.env.local`.
2. Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`), and server-only `SUPABASE_SERVICE_ROLE_KEY`.
3. Run all SQL migrations in `supabase/migrations/` in numeric order (`0001` → `0004`), then run `supabase/seed.sql`.
4. Sign in at `/login`, then promote your own user once in SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
   ```

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for deployment and backup steps.
