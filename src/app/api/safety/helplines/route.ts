import { type NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitResponse } from "@/features/shared-dhruv/api-rate-limit";
import { SAFETY_OFFICIAL } from "@/features/women-safety/data/safety-official-data";

/**
 * Official national & district emergency helplines API (read-only, zero user tracking).
 */
export async function GET(request: NextRequest) {
  const rl = checkRateLimit(request, "safety-helplines", 120, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  const scope = (request.nextUrl.searchParams.get("scope") ?? "all").trim().toLowerCase();
  if (scope !== "all" && scope !== "national" && scope !== "local") {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_SCOPE",
          message: "scope must be all, national, or local.",
        },
      },
      { status: 400, headers: rl.headers },
    );
  }

  return NextResponse.json(
    {
      national_helplines: scope === "local" ? [] : SAFETY_OFFICIAL.national_helplines,
      local_helplines: scope === "national" ? [] : SAFETY_OFFICIAL.helplines,
      one_stop_centres: scope === "national" ? [] : SAFETY_OFFICIAL.one_stop_centres,
      crime_statistics_status: SAFETY_OFFICIAL.crime_statistics.status,
    },
    {
      headers: {
        ...rl.headers,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    },
  );
}
