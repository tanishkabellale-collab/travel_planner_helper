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
  const stateFilter = (request.nextUrl.searchParams.get("state") ?? "").trim().toLowerCase();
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

  const localHelplines =
    scope === "national"
      ? []
      : stateFilter
        ? SAFETY_OFFICIAL.helplines.filter((h) => h.scope.toLowerCase().includes(stateFilter))
        : SAFETY_OFFICIAL.helplines;

  const oneStopCentres =
    scope === "national"
      ? []
      : stateFilter
        ? SAFETY_OFFICIAL.one_stop_centres.filter(
            (c) =>
              c.state.toLowerCase().includes(stateFilter) ||
              c.district.toLowerCase().includes(stateFilter),
          )
        : SAFETY_OFFICIAL.one_stop_centres;

  return NextResponse.json(
    {
      national_helplines: scope === "local" ? [] : SAFETY_OFFICIAL.national_helplines,
      local_helplines: localHelplines,
      one_stop_centres: oneStopCentres,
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
