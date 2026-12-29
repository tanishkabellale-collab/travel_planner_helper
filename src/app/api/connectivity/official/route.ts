import type { NextRequest } from "next/server";
import {
  fetchOfficialConnectivitySources,
  parseConnectivityDirectoryKindParam,
  parseConnectivityStateParam,
} from "@/features/connectivity/lib/connectivity-official";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const state = parseConnectivityStateParam(params.get("state"));
    const directoryKind = parseConnectivityDirectoryKindParam(params.get("kind"));
    const sources = await fetchOfficialConnectivitySources(state, directoryKind);

    return apiSuccess(
      {
        state,
        kind: directoryKind,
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
