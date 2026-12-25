import type { NextRequest } from "next/server";
import { queryVerifiedCareProviders } from "@/features/verified-care/lib/care-queries";
import { parseCareSearchParams } from "@/features/verified-care/lib/care-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const filters = parseCareSearchParams(request.nextUrl.searchParams);
    const responseData = await queryVerifiedCareProviders(filters);

    return apiSuccess(responseData, {
      status: 200,
      provenance: "simulated",
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
