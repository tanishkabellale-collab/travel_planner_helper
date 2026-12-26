import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db/repository";
import { apiError, uuidParamSchema } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const parsedId = uuidParamSchema.safeParse(id);
    if (!parsedId.success) {
      return apiError(400, "invalid_input", "Invalid place ID.");
    }

    const repo = getRepository();
    const place = await repo.getPlaceById(parsedId.data);
    if (!place) {
      return apiError(404, "not_found", "We could not find that place.");
    }

    return NextResponse.json({ item: place, mode: repo.mode }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/places/:id]", err instanceof Error ? err.message : "unknown_error");
    return apiError(500, "server_error", "Could not load place details.");
  }
}
