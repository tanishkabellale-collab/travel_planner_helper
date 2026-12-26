import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db/repository";
import { apiError, formatZodError, placeQuerySchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const raw: Record<string, string> = {};
    for (const key of [
      "type",
      "q",
      "city",
      "lat",
      "lng",
      "radius",
      "filters",
      "sort",
      "page",
      "limit",
    ]) {
      const value = sp.get(key);
      if (value !== null && value !== "") {
        raw[key] = value;
      }
    }

    const parsed = placeQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(400, "invalid_input", formatZodError(parsed.error));
    }

    const repo = getRepository();
    const result = await repo.listPlaces(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("[GET /api/places]", err instanceof Error ? err.message : "unknown_error");
    return apiError(500, "server_error", "Could not load places right now. Please try again.");
  }
}
