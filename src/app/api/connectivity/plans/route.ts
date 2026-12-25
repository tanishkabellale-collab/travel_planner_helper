import type { NextRequest } from "next/server";
import { fetchConnectivityPlans } from "@/features/connectivity/lib/connectivity-queries";
import { parsePlanTypeParam } from "@/features/connectivity/lib/connectivity-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const planType = parsePlanTypeParam(request.nextUrl.searchParams.get("type"));
    const plans = await fetchConnectivityPlans(planType);

    return apiSuccess(
      {
        plans,
        count: plans.length,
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
