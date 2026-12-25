# Traveler Helper Platform

A monorepo travel-tech platform built around five independent, integrated modules:

1. **Feature 9 – Smart Travel Phrasebook** (`frontend/src/features/phrasebook/`) — *UI ready, awaiting backend API*
2. **Feature 7 – True Cost Calculator** (`frontend/src/features/cost-calculator/`) — *Planned*
3. **Feature 20 – Travel Help Desk & Emergency Assistance** (`frontend/src/features/help-desk/`) — *Planned*
4. **Feature 8 – Fair Price Guide & Tourist Scam Alerts** (`frontend/src/features/fair-price/`) — *Planned*
5. **Feature 10 – Unified Trip Planner** (`frontend/src/features/trip-planner/`) — *Planned*

## Monorepo Structure

```text
traveler-helper-platform/
├── frontend/
│   ├── src/
│   │   ├── app/              # App root & router
│   │   ├── components/       # Reusable UI primitives & layouts
│   │   ├── pages/            # Landing, Login, Register, Dashboard, Profile, Settings, 404
│   │   ├── features/
│   │   │   ├── phrasebook/
│   │   │   ├── cost-calculator/
│   │   │   ├── fair-price/
│   │   │   ├── trip-planner/
│   │   │   └── help-desk/
│   │   ├── services/         # apiClient, env config
│   │   ├── hooks/            # Shared hooks
│   │   ├── contexts/         # ThemeContext (persistent Light / Dark / System)
│   │   ├── utils/            # Validators, className helpers
│   │   └── styles/           # Tailwind CSS v4 tokens
│   ├── public/
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── core/
│   ├── tests/
│   └── requirements.txt
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── docs/
│   └── architecture.md
├── .env.example
├── .gitignore
└── README.md
```

## Running the Frontend

```bash
cd frontend
npm install
npm run dev
```

Build for production:

```bash
cd frontend
npm run build
```

## Backend & Supabase

- **Database & Auth:** Supabase (PostgreSQL + Auth) — secrets stay strictly in gitignored environment files (see [.env.example](.env.example)).
- **Backend:** Python service scaffold reserved in `backend/`. Implementation will begin once the backend architecture (e.g., FastAPI endpoints, Supabase client/SQLAlchemy setup, and auth middleware) is confirmed.
- **Documentation:** See [docs/architecture.md](docs/architecture.md).

> **Note:** Earlier Express/SQLite prototype code for Feature 9 is preserved in Git history (`4608298`) for easy reference when porting its API contract and multilingual seed data to Supabase + Python.
