import { fetchConnectivityLocationById } from "@/features/connectivity/lib/connectivity-queries";
import { AppError, apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

interface ConnectivityByIdRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: ConnectivityByIdRouteContext) {
  try {
    const { id } = await context.params;
    const location = await fetchConnectivityLocationById(id);

    if (!location) {
      throw new AppError({
        code: "NOT_FOUND",
        message: "Connectivity location not found.",
        status: 404,
        expose: true,
      });
    }

    return apiSuccess(
      { location },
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
