import type { NextRequest } from "next/server";
import {
  fetchOfficialEvNetworks,
  parsePowerMapNetworkKindParam,
  parsePowerMapStateParam,
} from "@/features/powermap/lib/powermap-official";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const state = parsePowerMapStateParam(params.get("state"));
    const networkKind = parsePowerMapNetworkKindParam(params.get("kind"));
    const networks = await fetchOfficialEvNetworks(state, networkKind);

    return apiSuccess(
      {
        state,
        kind: networkKind,
        totalCount: networks.length,
        liveStatusAvailable: false,
        individualStationsCount: 0,
        networks,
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
