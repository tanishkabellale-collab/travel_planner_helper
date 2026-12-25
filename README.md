# Traveler Helper Platform

A modular, production-oriented React web application foundation designed to host five independent yet connected travel modules:

1. **True Cost Calculator** (`/modules/true-cost-calculator`)
2. **Fair Price Guide & Tourist Scam Alerts** (`/modules/fair-price-guide`)
3. **Smart Travel Phrasebook** (`/modules/smart-phrasebook`)
4. **Unified Trip Planner** (`/modules/unified-trip-planner`)
5. **Travel Help Desk & Emergency Assistance** (`/modules/travel-help-desk`)

> **Status:** Foundation build only. The five modules and backend API integrations are intentionally **not implemented yet**. Forms perform real client-side validation and transparently report when `VITE_API_BASE_URL` is not configured.

## Tech Stack

- **React 18** + **Vite 6** (JavaScript)
- **Tailwind CSS v4** (`@tailwindcss/vite`) with class-based Light / Dark / System theming
- **React Router 7**
- **Lucide React** icons

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Optional: create a local environment file (gitignored)
cp .env.example .env.local

# 3. Start the development server
npm run dev

# 4. Build for production
npm run build
```

## Environment Variables

Configure public client variables via `.env.local` (never commit secrets or `.env*` files):

| Variable | Purpose |
| --- | --- |
| `VITE_APP_NAME` | Display name of the platform |
| `VITE_APP_ENV` | Environment label (`development`, `staging`, `production`) |
| `VITE_API_BASE_URL` | Backend API base URL (empty by default until connected) |
| `VITE_SUPPORT_EMAIL` | Optional contact email shown in the footer and settings |

## Folder Structure

```text
src/
├── app/            # App root, router, and centralized env config
├── components/
│   ├── layout/     # PublicLayout, AppLayout (sidebar + drawer), BrandLogo, Footer
│   └── ui/         # Reusable primitives (Button, Card, Input, Select, Switch, Alert, etc.)
├── context/        # ThemeContext (persistent light/dark/system mode)
├── lib/            # Shared utilities (apiClient, validators, cn)
├── modules/        # Module registry + placeholder route shell (future modules live here)
├── pages/          # Landing, Login, Register, Dashboard, Profile, Settings, 404
└── styles/         # Tailwind CSS v4 import and design tokens
```

## Theme Persistence

- Users can toggle between **Light** and **Dark** themes from any header or choose **Light / Dark / System** in **Settings**.
- Preference is saved in `localStorage` under `thp_theme` and applied before first paint via a lightweight inline script in `index.html`.
