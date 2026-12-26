import type { NextRequest } from "next/server";
import {
  deleteUserReview,
  submitExperienceReview,
} from "@/features/localpicks/lib/localpicks-repository";
import {
  parseJsonBody,
  parsePositiveIntId,
  validateReviewInput,
} from "@/features/localpicks/lib/localpicks-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

interface LocalPickReviewsRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: LocalPickReviewsRouteContext) {
  try {
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const input = validateReviewInput(body);
    const review = await submitExperienceReview(id, input);

    return apiSuccess(
      { review },
      {
        status: 201,
        provenance: "community-reported",
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, context: LocalPickReviewsRouteContext) {
  try {
    const { id } = await context.params;
    const reviewId = parsePositiveIntId(request.nextUrl.searchParams.get("reviewId"), "reviewId");
    const result = await deleteUserReview(id, reviewId);

    return apiSuccess(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
