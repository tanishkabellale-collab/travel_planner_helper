import type { NextRequest } from "next/server";
import { getMenuLensDataSource } from "@/features/menulens/lib/menulens-repository";
import { runConsentedVisionExtraction } from "@/features/menulens/lib/menulens-vision";
import type { MenuDishDefinition } from "@/features/menulens/types";
import { AppError, apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const consentValue = formData.get("consent");
    const consentGranted = consentValue === "true";

    if (!consentGranted) {
      throw new AppError({
        code: "BAD_REQUEST",
        message:
          "Explicit consent checkbox must be confirmed before sending images to external vision processing.",
        status: 400,
        expose: true,
      });
    }

    const fileEntry = formData.get("image");
    if (!(fileEntry instanceof File)) {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Menu image file is required.",
        status: 400,
        expose: true,
      });
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const imageBytes = new Uint8Array(arrayBuffer);

    let dishes: readonly MenuDishDefinition[] = [];
    try {
      const catalog = await getMenuLensDataSource().getCatalog();
      dishes = catalog.dishes;
    } catch {
      dishes = [];
    }

    const result = await runConsentedVisionExtraction({
      imageBytes,
      mimeType: fileEntry.type,
      consentGranted,
      dishes,
    });

    return apiSuccess(result, {
      status: 200,
      provenance: "unknown",
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
