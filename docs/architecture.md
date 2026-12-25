# Platform Architecture

This document describes the implemented Phase 0 architecture of the Traveler Helper Platform and how future feature modules integrate into it.

## 1. High-Level Architecture

```mermaid
flowchart TD
    Browser["Browser Client (React 19)"] -->|"HTTP Request"| Proxy["Next.js Proxy (src/proxy.ts)"]
    Proxy -->|"updateSupabaseSession()"| SupabaseAuth["Supabase Auth"]
    Proxy -->|"Request with refreshed cookies"| AppRouter["Next.js App Router (src/app/)"]

    AppRouter -->|"Server Auth Read"| ServerSupa["src/lib/supabase/server.ts"]
    AppRouter -->|"Public /api/health & /api/auth/logout"| Errors["src/lib/errors.ts (apiSuccess / apiError)"]
    AppRouter -->|"Renders Shell & Dashboard"| LayoutUI["src/components/layout/ & ui/"]

    LayoutUI -->|"Reads active & planned routes"| NavReg["src/lib/navigation.ts"]
    NavReg -->|"Aggregates modules"| FeatureReg["src/features/registry.ts"]

    FeatureReg --> F1["src/features/connectivity"]
    FeatureReg --> F3["src/features/powermap"]
    FeatureReg --> F4["src/features/verified-care"]
    FeatureReg --> F5["src/features/menulens"]
    FeatureReg --> F6["src/features/localpicks"]

    Browser -->|"Client Auth Actions"| BrowserSupa["src/lib/supabase/client.ts"]
    BrowserSupa --> SupabaseAuth
```

---

## 2. Modular Feature Architecture

All five travel capabilities are structured as isolated domain modules under `src/features/<slug>/`:

- `src/features/connectivity/` (Feature #1: Smart Connectivity Finder)
- `src/features/powermap/` (Feature #3: PowerMap)
- `src/features/verified-care/` (Feature #4: VerifiedCareFinder)
- `src/features/menulens/` (Feature #5: MenuLens)
- `src/features/localpicks/` (Feature #6: LocalPicks)

### Module Contract

Each module currently exposes:

- `index.ts` — exports a typed `FeatureDefinition` descriptor (`slug`, `number`, `name`, `shortLabel`, `description`, `plannedRoute`, `status`, `capabilities`) and re-exports public types.
- `types.ts` — domain-scoped TypeScript contracts extending `ProvenanceMetadata` from `@/types`.

As documented in [src/features/README.md](../src/features/README.md):

- Feature modules **never import from one another**.
- Cross-cutting contracts live only in `src/types/`, shared helpers in `src/lib/`, and shared UI in `src/components/ui/`.
- `src/features/registry.ts` is the sole aggregator exposing `FEATURE_MODULES` and `getFeatureBySlug()`.

---

## 3. Server and Client Boundaries

The codebase enforces strict separation between server execution and client bundles:

- **Environment access (`src/lib/env.ts`):**
  - `getPublicEnv()` reads `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, validating URLs and returning `isSupabaseConfigured` + non-fatal `warnings`.
  - `getServerEnv()` extends public configuration with `SUPABASE_SERVICE_ROLE_KEY` and explicitly throws if invoked in a browser context (`typeof window !== "undefined"`).
- **Supabase clients:**
  - `src/lib/supabase/server.ts` uses `cookies()` from `next/headers` for Server Components and Route Handlers (`createSupabaseServerClient()`, `getCurrentUser()`).
  - `src/lib/supabase/client.ts` exposes a singleton `createSupabaseBrowserClient()` for `"use client"` components (`AuthForm`, `SignOutButton`).
  - Both return `null` cleanly when Supabase environment variables are absent, allowing `/` and `/api/health` to run without crashing.
- **Serializable props:** Server Components such as `src/app/page.tsx` fetch `getCurrentUser()` on the server and pass only plain primitives (`userEmail: string | null`, `isAuthConfigured: boolean`) into client shell components (`AppShell`, `SiteHeader`, `MobileNav`).

---

## 4. Authentication and Session Flow

Authentication uses Supabase Auth with Next.js 16's `proxy` convention:

1. **Session refresh (`src/proxy.ts` → `src/lib/supabase/proxy.ts`):**
   - Incoming requests (excluding `_next/static`, `_next/image`, `favicon.ico`, `/api/health`, and image assets) pass through `updateSupabaseSession()`.
   - When configured, `supabase.auth.getUser()` refreshes expiring session cookies on both the request and response.
2. **Sign-up and Login (`src/app/(auth)/signup/page.tsx`, `src/app/(auth)/login/page.tsx`, `src/components/auth/AuthForm.tsx`):**
   - Client-side validation checks email format, minimum password length (8 characters on sign-up), and matching confirmation password.
   - Sign-up passes `emailRedirectTo` targeting `/auth/callback?next=<safePath>`.
   - Supabase error codes are mapped via `mapAuthErrorMessage()` in `src/lib/auth.ts` to safe user messages without exposing internals.
3. **Email Confirmation Callback (`src/app/(auth)/auth/callback/route.ts`):**
   - Exchanges PKCE `code` (`exchangeCodeForSession`) or verifies `token_hash` + `type` (`verifyOtp`).
   - Validates `next` through `sanitizeRedirectPath()` (allowing only single-slash relative same-origin paths) to prevent open redirects.
4. **Logout (`src/components/auth/SignOutButton.tsx` + `src/app/api/auth/logout/route.ts`):**
   - Signs out via the browser client and `POST /api/auth/logout` to clear server cookies, then triggers `router.refresh()`.

---

## 5. Error Handling Foundation

Error normalization and API formatting live in `src/lib/errors.ts`:

- `AppError` maps canonical `AppErrorCode` values (`BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `CONFIGURATION_ERROR`, `EXTERNAL_SERVICE_ERROR`, `INTERNAL_ERROR`) to HTTP status codes.
- Errors with `status >= 500` or `expose: false` return a generic message to clients (`"An unexpected error occurred. Please try again."`), stripping stack traces and details while logging server-side.
- `apiSuccess()` and `apiError()` return consistent `ApiResponse<T>` JSON envelopes (`ok`, `data` or `error`, `meta.timestamp`).
- UI fault isolation is handled by `src/components/ui/ErrorBoundary.tsx`, route-level `src/app/error.tsx`, root fallback `src/app/global-error.tsx`, and custom `src/app/not-found.tsx`.

---

## 6. Navigation Registry & Shared UI

### Navigation Registry (`src/lib/navigation.ts`)

- Combines the active `Overview` route (`/`) with all five modules from `FEATURE_MODULES`.
- While a feature's `status` is `"planned"`, `href` is `null` and `plannedHref` holds the future route (`/features/<slug>`).
- `NavLinks` and `ModuleGrid` render active links for implemented routes and disabled/non-navigable indicators for planned modules, preventing 404s or broken navigation.

### Shared UI Components (`src/components/`)

- **Layout:** `AppShell`, `SiteHeader`, `SidebarNav` (`lg+`), `MobileNav` (accessible `Escape`-closable drawer below `lg`), `PageContainer`, `PageHeader`.
- **UI Primitives:** `Button`, `LinkButton`, `Card` family, `Input`, `Badge`, `Icons` (`ModuleIcon` inline SVGs), `StateViews` (`LoadingState`, `EmptyState`, `ErrorState`), `ErrorBoundary`.
- **Dashboard:** `ModuleGrid` rendering all five planned feature cards on `/`.

---

## 7. Future Feature Integration Approach

When implementing any feature (starting with Feature #1):

1. Add domain schemas, data-fetching helpers, and feature components inside `src/features/<slug>/`.
2. Add the App Router page at `src/app/features/<slug>/page.tsx` (wrapped in `AppShell` and `PageContainer`) and API routes under `src/app/api/features/<slug>/` using `apiSuccess` / `apiError`.
3. Update the feature's `status` in `src/features/<slug>/index.ts` from `"planned"` to `"active"`, which automatically activates its navigation link in `SidebarNav`, `MobileNav`, and `ModuleGrid`.
4. Attach `ProvenanceMetadata` to every returned record and push spatial/text filtering down to PostgreSQL/PostGIS once feature tables are created.
5. Install `leaflet` (and map types/wrappers) when implementing the first map-enabled feature.
