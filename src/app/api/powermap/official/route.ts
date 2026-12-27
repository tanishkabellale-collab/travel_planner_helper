import type { NextRequest } from "next/server";
import {
  fetchOfficialEvNetworks,
  parsePowerMapStateParam,
} from "@/features/powermap/lib/powermap-official";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const state = parsePowerMapStateParam(request.nextUrl.searchParams.get("state"));
    const networks = await fetchOfficialEvNetworks(state);

    return apiSuccess(
      {
        state,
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
