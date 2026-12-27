import type { NextRequest } from "next/server";
import {
  fetchOfficialConnectivitySources,
  parseConnectivityStateParam,
} from "@/features/connectivity/lib/connectivity-official";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const state = parseConnectivityStateParam(request.nextUrl.searchParams.get("state"));
    const sources = await fetchOfficialConnectivitySources(state);

    return apiSuccess(
      {
        state,
        totalCount: sources.length,
        liveCoverageAvailable: false,
        verifiedHotspotsCount: 0,
        sources,
      },
      {
        status: 200,
        provenance: "verified",
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}
