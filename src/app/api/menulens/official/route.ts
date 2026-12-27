import type { NextRequest } from "next/server";
import {
  fetchOfficialMenuLensSources,
  parseMenuLensStateParam,
} from "@/features/menulens/lib/menulens-official";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const state = parseMenuLensStateParam(request.nextUrl.searchParams.get("state"));
    const sources = await fetchOfficialMenuLensSources(state);

    return apiSuccess(
      {
        state,
        totalCount: sources.length,
        isRestaurantMenuData: false,
        menuPricesAvailable: false,
        allergenCertificationAvailable: false,
        nutritionDataAvailable: false,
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
