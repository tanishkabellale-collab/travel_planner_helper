import type { NextRequest } from "next/server";
import { queryRankedLocalPicks } from "@/features/localpicks/lib/localpicks-repository";
import { parseLocalPickSearchParams } from "@/features/localpicks/lib/localpicks-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const filters = parseLocalPickSearchParams(request.nextUrl.searchParams, {
      defaultAsOf: new Date().toISOString(),
    });
    const result = await queryRankedLocalPicks(filters);
    const hasOfficialVerified = result.experiences.some((exp) => exp.dataStatus === "verified");
    const hasCommunityRecords = result.experiences.some((exp) => !exp.isDemo);

    return apiSuccess(result, {
      status: 200,
      provenance: hasOfficialVerified
        ? "verified"
        : hasCommunityRecords
          ? "community-reported"
          : "simulated",
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
