import type { NextRequest } from "next/server";
import { queryVerifiedCareProviderById } from "@/features/verified-care/lib/care-queries";
import {
  parseCareSearchParams,
  validateCareIdentifier,
} from "@/features/verified-care/lib/care-validation";
import { AppError, apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

interface VerifiedCareByIdContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: VerifiedCareByIdContext) {
  try {
    const { id } = await context.params;
    const validId = validateCareIdentifier(id);
    const parsedFilters = parseCareSearchParams(request.nextUrl.searchParams);
    const detail = await queryVerifiedCareProviderById(validId, parsedFilters);

    if (!detail) {
      throw new AppError({
        code: "NOT_FOUND",
        message: "Doctor profile not found.",
        status: 404,
        expose: true,
      });
    }

    return apiSuccess(detail, {
      status: 200,
      provenance: detail.provider.provenance,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
