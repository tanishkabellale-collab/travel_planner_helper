# Travelerly: audit fixes (27 December 2026)

Fixes for the 31 audit issues (AUD-01 to AUD-31). No new product modules were built.

## Run it
    pnpm install
    pnpm dev                 # or: pnpm build && pnpm start
    pnpm typecheck && pnpm lint && pnpm test
    pnpm exec playwright install chromium   # once
    pnpm build && pnpm test:e2e

Set NEXT_PUBLIC_SITE_URL to your real address before deploying (share images).

## Behaviour changes to know about
- Every status badge reads "Demo · ..." and records now separate Available / Not available / Unknown.
- Ticked filters must ALL be met. Street parking no longer counts as accessible parking.
- A "Verified" headline needs at least half of a record's details to be verified.
- The assistant was rewritten around the same interface. It is still keyword rules, not AI.
- Deleting a trip and resetting demo data ask for confirmation.
- Image optimisation is on; the content security policy is enforced.
- Unused UI files, the `cn` package and the `shadcn` package were removed
  (its stylesheet is now `app/shadcn-tailwind.css`).
- `pnpm-workspace.yaml` overrides patch vulnerable transitive packages.

## Only partly fixed
- AUD-15: trips can be renamed, redated and reordered. The assistant still cannot build itineraries.
- AUD-19: photos are labelled illustrative and mismatched ones removed. Real licensed photos are still needed.
- AUD-29: the policy is enforced but still allows inline scripts, which Next.js needs without per-request nonces.
