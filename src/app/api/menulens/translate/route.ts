import type { NextRequest } from "next/server";
import { getMenuLensDataSource } from "@/features/menulens/lib/menulens-repository";
import { translateMenuText } from "@/features/menulens/lib/menulens-translate";
import type { MenuDishDefinition, TranslationLanguage } from "@/features/menulens/types";
import { AppError, apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

const VALID_LANGUAGES = new Set<TranslationLanguage>(["en", "hi", "mr"]);

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      text?: unknown;
      targetLanguage?: unknown;
      sourceLanguage?: unknown;
    };

    if (typeof body.text !== "string" || !body.text.trim()) {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Menu text to translate is required.",
        status: 400,
        expose: true,
      });
    }

    const rawTarget = typeof body.targetLanguage === "string" ? body.targetLanguage : "en";
    if (!VALID_LANGUAGES.has(rawTarget as TranslationLanguage)) {
      throw new AppError({
        code: "BAD_REQUEST",
        message: "Unsupported target language. Allowed values: en, hi, mr.",
        status: 400,
        expose: true,
      });
    }

    const sourceLanguage =
      typeof body.sourceLanguage === "string" &&
      VALID_LANGUAGES.has(body.sourceLanguage as TranslationLanguage)
        ? (body.sourceLanguage as TranslationLanguage)
        : undefined;

    let dishes: readonly MenuDishDefinition[] = [];
    try {
      const catalog = await getMenuLensDataSource().getCatalog();
      dishes = catalog.dishes;
    } catch {
      dishes = [];
    }

    const result = await translateMenuText({
      text: body.text,
      targetLanguage: rawTarget as TranslationLanguage,
      sourceLanguage,
      dishes,
    });

    return apiSuccess(result, {
      status: 200,
      provenance: result.isCurated ? "simulated" : "unknown",
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
