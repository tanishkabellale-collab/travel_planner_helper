import { getMenuLensDataSource } from "@/features/menulens/lib/menulens-repository";
import { getServerEnv } from "@/lib/env";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dataSource = getMenuLensDataSource();
    const catalog = await dataSource.getCatalog();
    const env = getServerEnv();

    return apiSuccess(
      {
        ...catalog,
        isVisionConfigured: env.hasMenulensVisionKey,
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
