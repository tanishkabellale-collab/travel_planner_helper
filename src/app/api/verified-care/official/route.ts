import type { NextRequest } from "next/server";
import {
  fetchOfficialCareFacilities,
  parseCareOfficialStateParam,
} from "@/features/verified-care/lib/care-official";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const state = parseCareOfficialStateParam(request.nextUrl.searchParams.get("state"));
    const facilities = await fetchOfficialCareFacilities(state);

    return apiSuccess(
      {
        state,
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
