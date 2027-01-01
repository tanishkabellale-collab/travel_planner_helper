import { type NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitResponse } from "@/features/shared-dhruv/api-rate-limit";
import { INSURANCE_OFFICIAL } from "@/features/travel-insurance/data/insurance-official-data";

/**
 * Factual Indian travel insurance policy wordings / CIS API (no rankings, premiums, or sales).
 */
export async function GET(request: NextRequest) {
  const rl = checkRateLimit(request, "insurance-policies", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const statusFilter = (request.nextUrl.searchParams.get("status") ?? "").trim();

  if (
    statusFilter &&
    statusFilter !== "verified_official" &&
    statusFilter !== "needs_verification"
  ) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_STATUS",
          message: "status must be verified_official or needs_verification.",
        },
      },
      { status: 400, headers: rl.headers },
    );
  }

  const policies = INSURANCE_OFFICIAL.policies.filter((p) => {
    if (statusFilter && p.status !== statusFilter) return false;
    if (!q) return true;
    return (
      p.insurer.toLowerCase().includes(q) ||
      p.product.toLowerCase().includes(q) ||
      p.uin.toLowerCase().includes(q)
    );
  });

  return NextResponse.json(
    {
      count: policies.length,
      total: INSURANCE_OFFICIAL.policies.length,
      regulator: INSURANCE_OFFICIAL.regulator,
      policies,
    },
    {
      headers: {
        ...rl.headers,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    },
  );
}
