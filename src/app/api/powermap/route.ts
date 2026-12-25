import type { NextRequest } from "next/server";
import { fetchPowerMapLocations } from "@/features/powermap/lib/powermap-queries";
import { parsePowerMapSearchParams } from "@/features/powermap/lib/powermap-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { criteria, nearby } = parsePowerMapSearchParams(request.nextUrl.searchParams);
    const result = await fetchPowerMapLocations(criteria, nearby);

    return apiSuccess(
      {
        locations: result.locations,
        spatialEngine: result.spatialEngine,
        count: result.locations.length,
      },
      {
        status: 200,
        provenance: "simulated",
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}
