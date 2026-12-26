import { reviewHostSubmission } from "@/features/localpicks/lib/localpicks-repository";
import {
  parseJsonBody,
  parsePositiveIntId,
  validateSubmissionReviewInput,
} from "@/features/localpicks/lib/localpicks-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

interface LocalPickSubmissionReviewContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: LocalPickSubmissionReviewContext) {
  try {
    const { id } = await context.params;
    const submissionId = parsePositiveIntId(id, "submissionId");
    const body = await parseJsonBody(request);
    const input = validateSubmissionReviewInput(body);
    const submission = await reviewHostSubmission(submissionId, input);

    return apiSuccess(
      { submission },
      {
        status: 200,
        provenance: submission.isDemo ? "simulated" : "community-reported",
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}
