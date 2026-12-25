import {
  fetchPowerMapLocationById,
  fetchPowerMapReports,
} from "@/features/powermap/lib/powermap-queries";
import { AppError, apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

interface PowerMapByIdContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: PowerMapByIdContext) {
  try {
    const { id } = await context.params;
    const location = await fetchPowerMapLocationById(id);

    if (!location) {
      throw new AppError({
        code: "NOT_FOUND",
        message: "Charging location not found.",
        status: 404,
        expose: true,
      });
    }

    const reports = await fetchPowerMapReports(location.id);

    return apiSuccess(
      {
        location,
        reports,
      },
      {
        status: 200,
        provenance: location.provenance,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}
