# Development Guide

This guide defines the workflow, coding standards, verification steps, and repository rules for developing the Traveler Helper Platform.

---

## 1. Development Workflow

- **Phased delivery:** Phase 0 establishes the shared foundation only. Features #1, #3, #4, #5, and #6 are built individually in dedicated phases after Phase 0.
- **Inspect before editing:** Always review existing configuration, types, and neighboring files before adding new code.
- **Keep scope tight:** Avoid creating speculative abstractions, placeholder database migrations, or dependencies for future phases before they are needed.

---

## 2. Coding Conventions

- **TypeScript:**
  - `strict: true` and `noUncheckedIndexedAccess: true` are enforced in `tsconfig.json`.
  - Use the `@/*` import alias mapping to `./src/*`.
  - Shared error, API, provenance, and feature descriptor types live in `src/types/index.ts`. Do not duplicate them inside features.
- **Formatting & Linting (`biome.json`):**
  - 2-space indentation, 100-character line width, double quotes, recommended Biome lint rules, and organized imports.
- **Styling & UI Tokens (`src/app/globals.css`):**
  - Use Tailwind CSS v4 utilities mapped to semantic tokens (`surface`, `surface-elevated`, `surface-muted`, `text-primary`, `text-muted`, `accent`, `accent-hover`, `accent-soft`, `navy-brand`, `navy-soft`, `border-subtle`).
  - Maintain consistent 8pt spacing increments (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`).
  - Preserve visible `:focus-visible` keyboard outlines and semantic HTML (`<button>`, `<a>`, `<label htmlFor>`).
- **Error Handling & APIs:**
  - Use `AppError`, `apiSuccess()`, and `apiError()` from `src/lib/errors.ts`.
  - Never expose stack traces, raw exception internals, or environment variables in API responses or client UI.
- **Data Integrity:**
  - Never fabricate real-world data as verified. Tag all feature records with `DataProvenance` (`verified`, `community-reported`, `simulated`, or `unknown`).

---

## 3. Feature Implementation Process

To implement a planned feature module (`<slug>`):

1. **Build inside `src/features/<slug>/`:**
   - Expand `types.ts` with domain-specific interfaces (extending `ProvenanceMetadata`).
   - Add feature UI under `src/features/<slug>/components/` and data/query helpers under `src/features/<slug>/lib/`.
   - Never import directly from another feature directory under `src/features/`.
2. **Add App Router & API endpoints:**
   - Create `src/app/features/<slug>/page.tsx` wrapped with `AppShell`, `PageContainer`, and `PageHeader` (plus `ErrorBoundary` around independent panels and `LoadingState` / `EmptyState` / `ErrorState` for async states).
   - Create `src/app/api/features/<slug>/route.ts` using `apiSuccess()` and `apiError()`.
3. **Activate in registry:**
   - Update `status` from `"planned"` to `"active"` in `src/features/<slug>/index.ts`.
   - `src/features/registry.ts` and `src/lib/navigation.ts` automatically promote the route across `SidebarNav`, `MobileNav`, and `ModuleGrid`.
4. **Update documentation:**
   - Update `docs/features.md` and `README.md` to reflect implemented endpoints, schemas, and status accurately.

---

## 4. Testing & Verification

Before concluding any task or phase, run the full static check suite inside the project root:

```bash
npm run lint
npm run typecheck
npm run build
```

When verifying runtime behavior:

- Confirm `GET /api/health` returns `HTTP 200` with `{ ok: true, ... }` and no leaked env values.
- Confirm unknown routes return `HTTP 404` with the custom `not-found.tsx` view.
- Verify responsive layouts at mobile (`375px`) and desktop (`1440px`) viewports, checking keyboard navigation (`Tab`, `Escape` on `MobileNav`) and zero horizontal overflow.
- Verify auth flows (`/signup` → email confirmation via `/auth/callback` → `/login` → refresh persistence → **Sign out**) when testing Supabase Auth changes.
- Only report checks as passing when directly executed and observed after the final edit.

---

## 5. Environment Configuration

- Keep `.env.example` updated with **placeholder names and comments only**.
- Store actual local values in `.env.local` (ignored by `.gitignore`).
- Use `getPublicEnv()` for client-safe `NEXT_PUBLIC_*` values and `getServerEnv()` strictly inside server-only modules.
- Never hardcode keys, tokens, or project URLs in source files or documentation.

---

## 6. Git Workflow

- The GitHub repository is public—always verify `.env.local` and any `.pem`/`.key` files remain ignored via `git status` and `git check-ignore`.
- Work inside the synced repository root (`travel_planner_helper/travel_planner_helper/`). Do not alter the outer workspace `.git` directory.
- Do not commit or push changes without explicit user approval.
