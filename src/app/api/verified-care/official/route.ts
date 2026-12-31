import type { NextRequest } from "next/server";
import {
  fetchOfficialCareFacilities,
  parseCareOfficialFacilityTypeParam,
  parseCareOfficialLocationParams,
  parseCareOfficialStateParam,
} from "@/features/verified-care/lib/care-official";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const state = parseCareOfficialStateParam(params.get("state"));
    const facilityType = parseCareOfficialFacilityTypeParam(params.get("facilityType"));
    const query = (params.get("q") ?? "").trim().slice(0, 120);
    const userLocation = parseCareOfficialLocationParams(params.get("lat"), params.get("lng"));
    const includeUnverified = params.get("includeUnverified") === "1";

    const facilities = await fetchOfficialCareFacilities(state, {
      facilityType,
      query,
      userLocation,
      includeUnverified,
    });

    return apiSuccess(
      {
        state,
        facilityType,
        query,
        includeUnverified,
        hasUserLocation: userLocation !== null,
        totalCount: facilities.length,
        facilities,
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
