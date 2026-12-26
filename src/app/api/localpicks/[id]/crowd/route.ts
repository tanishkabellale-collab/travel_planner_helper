import { submitCrowdObservation } from "@/features/localpicks/lib/localpicks-repository";
import {
  parseJsonBody,
  validateCrowdObservationInput,
} from "@/features/localpicks/lib/localpicks-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

interface LocalPickCrowdRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: LocalPickCrowdRouteContext) {
  try {
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const input = validateCrowdObservationInput(body);
    const observation = await submitCrowdObservation(id, input);

    return apiSuccess(
      { observation },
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
