# Traveler Helper Platform

A modular, full-stack React + Express + SQLite travel platform organized around five independent yet connected modules:

1. **Feature 9 – Smart Travel Phrasebook** (`/modules/smart-phrasebook`) — **Live**
2. **Feature 7 – True Cost Calculator** (`/modules/true-cost-calculator`) — Planned
3. **Feature 20 – Travel Help Desk & Emergency Assistance** (`/modules/travel-help-desk`) — Planned
4. **Feature 8 – Fair Price Guide & Tourist Scam Alerts** (`/modules/fair-price-guide`) — Planned
5. **Feature 10 – Unified Trip Planner** (`/modules/unified-trip-planner`) — Planned

## Tech Stack

- **Frontend:** React 18, Vite 6, JavaScript, Tailwind CSS v4 (Light/Dark/System), React Router 7, Lucide React
- **Backend:** Node.js, Express 4, Zod validation
- **Database:** SQLite (`better-sqlite3`, WAL mode, foreign keys, idempotent seeding)
- **Tests:** Node built-in test runner (`node --test`)

## Getting Started

```bash
# 1. Install frontend & backend dependencies
npm install
npm --prefix server install

# 2. Seed SQLite database (idempotent)
npm run server:seed

# 3. Start backend API (http://127.0.0.1:4000)
npm run server:dev

# 4. In another terminal, start frontend (http://127.0.0.1:5173)
#    Vite proxies `/api` requests automatically to the backend.
npm run dev
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite frontend dev server with `/api` proxy |
| `npm run build` | Production build of frontend |
| `npm run server:dev` | Start Express API with `--watch` |
| `npm run server:start` | Start Express API |
| `npm run server:seed` | Run idempotent SQLite seed script |
| `npm run server:test` | Run backend integration tests (`node --test`) |

## Environment Variables

Never commit `.env`, `.env.local`, API keys, or local `.db` files.

- Frontend template: [.env.example](.env.example) (`VITE_APP_NAME`, `VITE_APP_ENV`, `VITE_API_BASE_URL`, `VITE_SUPPORT_EMAIL`)
- Backend template: [server/.env.example](server/.env.example) (`PORT`, `NODE_ENV`, `CORS_ORIGIN`, `DATABASE_PATH`)

## Feature 9 – Smart Travel Phrasebook

- **Database schema:** `languages`, `phrase_categories`, and `phrases` (foreign keys, check constraints, indexes, unique partial index on seeded phrases)
- **Seeded content:** 6 languages (Japanese, Spanish, French, Hindi, German, Thai), 6 categories, 58 curated phrases
- **API endpoints:**
  - `GET /api/health`
  - `GET /api/phrasebook/meta`
  - `GET /api/phrasebook/phrases` (filters: `language`, `category`, `formality`, `search`, `emergencyOnly`, `bookmarkedOnly`, `customOnly`)
  - `GET /api/phrasebook/phrases/:id`
  - `POST /api/phrasebook/phrases` (creates custom phrase with Zod validation)
  - `PATCH /api/phrasebook/phrases/:id` (updates custom phrases; protects built-in entries)
  - `PATCH /api/phrasebook/phrases/:id/bookmark` (persists bookmark toggles on all phrases)
  - `DELETE /api/phrasebook/phrases/:id` (deletes custom phrases only)
- **UI capabilities:** Language strip with cultural tips, live debounced search + category/formality/chip filters, device pronunciation (`speechSynthesis`) with graceful fallback, one-tap copy, full-screen **Show Local** communication card, custom phrase create/edit/delete modal, and Light/Dark theme support.
