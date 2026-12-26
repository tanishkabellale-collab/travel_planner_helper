import type { NextRequest } from "next/server";
import { getLocalPickDetail } from "@/features/localpicks/lib/localpicks-repository";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

interface LocalPickDetailRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: LocalPickDetailRouteContext) {
  try {
    const { id } = await context.params;
    const detail = await getLocalPickDetail(id, request.nextUrl.searchParams);

    return apiSuccess(detail, {
      status: 200,
      provenance: detail.experience.provenance,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
