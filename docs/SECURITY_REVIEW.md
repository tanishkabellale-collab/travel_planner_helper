# Security Review Summary (Phase 7)

| Area | Status | Notes |
| --- | --- | --- |
| Secret exposure | Checked | `.env.local` ignored in `.gitignore`; `supabase-admin.ts` guarded against browser import; no keys committed in Git history. |
| RLS & RBAC | Verified in SQL | All tables enable RLS across `0001`, `0002`, and `0003` migrations. Trigger `profiles_prevent_role_change` blocks users from modifying their own role. Admin writes require `public.is_admin()`. Live Supabase RLS execution still requires project credentials. |
| Input validation | Verified | All write APIs (`/api/reports`, `/api/admin/reports/[id]`, `/api/translate`, `/api/trips`, `/api/cases`, `/api/assistant`) validate inputs with Zod v4 and return `{"error":{"code","message"}}`. |
| Upload sanitization | Verified | `POST /api/admin/upload` checks MIME (`jpeg/png/webp`), size (≤5 MB), and strips EXIF/GPS/IPTC/XMP metadata with `sharp`. |
| Companion matching flag | Verified | `ENABLE_COMPANIONS` defaults OFF; nav hidden, `/companions` returns 404, `/api/companions` returns 404. |
| Assistant safety | Verified | Emergency keywords redirect to `112`; prompt-injection phrases refused; unknown questions answered honestly; rate-limited. |
| HTTP headers | Added | `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`. |
| Location privacy | Verified | `/safety` shares location only on explicit button press; menu photos never uploaded or stored by default. |
| Known gap before prod | Action required | Swap in-memory rate limiter (`src/lib/rate-limit.ts`) for distributed KV on multi-instance Vercel; test live Supabase RLS policies once project keys are configured. |
