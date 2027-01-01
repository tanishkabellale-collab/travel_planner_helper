import type { NextRequest } from "next/server";
import { fetchPowerMapLocations } from "@/features/powermap/lib/powermap-queries";
import { parsePowerMapSearchParams } from "@/features/powermap/lib/powermap-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { criteria, nearby } = parsePowerMapSearchParams(request.nextUrl.searchParams);
    const result = await fetchPowerMapLocations(criteria, nearby);

    const hasVerified = result.locations.some(
      (loc) => !loc.isDemo && loc.dataStatus === "verified",
    );
    const provenance =
      criteria.dataset === "verified" || hasVerified
        ? "verified"
        : criteria.dataset === "demo"
          ? "simulated"
          : "community-reported";

    return apiSuccess(
      {
        state: criteria.state ?? "all",
        dataset: criteria.dataset ?? "verified",
        locations: result.locations,
        spatialEngine: result.spatialEngine,
        count: result.locations.length,
        liveAvailabilityAvailable: false,
      },
      {
        status: 200,
        provenance,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}
