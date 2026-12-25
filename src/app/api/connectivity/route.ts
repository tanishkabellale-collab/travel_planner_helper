import type { NextRequest } from "next/server";
import { fetchConnectivityLocations } from "@/features/connectivity/lib/connectivity-queries";
import { parseConnectivitySearchParams } from "@/features/connectivity/lib/connectivity-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { criteria, nearby } = parseConnectivitySearchParams(request.nextUrl.searchParams);
    const result = await fetchConnectivityLocations(criteria, nearby);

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
