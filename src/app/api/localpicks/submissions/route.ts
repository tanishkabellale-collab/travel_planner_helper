import {
  createHostSubmission,
  listHostSubmissions,
} from "@/features/localpicks/lib/localpicks-repository";
import {
  parseJsonBody,
  validateHostSubmissionInput,
} from "@/features/localpicks/lib/localpicks-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const submissions = await listHostSubmissions();
    return apiSuccess(
      { submissions, totalCount: submissions.length },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const input = validateHostSubmissionInput(body);
    const submission = await createHostSubmission(input);

    return apiSuccess(
      { submission },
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
