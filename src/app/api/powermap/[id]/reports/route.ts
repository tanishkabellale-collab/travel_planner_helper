import { submitPowerMapReport } from "@/features/powermap/lib/powermap-queries";
import { parseCreateReportPayload } from "@/features/powermap/lib/powermap-validation";
import { AppError, apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

interface PowerMapReportRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: PowerMapReportRouteContext) {
  try {
    const { id } = await context.params;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Request body must be valid JSON.",
        status: 400,
        expose: true,
      });
    }

    const input = parseCreateReportPayload(body);
    const report = await submitPowerMapReport(id, input);

    return apiSuccess(
      { report },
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
