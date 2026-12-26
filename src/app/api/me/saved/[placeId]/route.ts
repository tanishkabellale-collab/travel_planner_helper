import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { apiError, uuidParamSchema } from "@/lib/validation";

export async function PUT(
  _request: NextRequest,
  context: { params: Promise<{ placeId: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return apiError(401, "sign_in_required", "Please sign in to save places.");
    }

    const { placeId } = await context.params;
    const parsedId = uuidParamSchema.safeParse(placeId);
    if (!parsedId.success) {
      return apiError(400, "invalid_input", "Invalid place ID.");
    }

    const repo = getRepository();
    await repo.savePlace(user.id, parsedId.data);
    return NextResponse.json({ saved: true, place_id: parsedId.data }, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("NOT_FOUND:")) {
      return apiError(404, "not_found", msg.replace("NOT_FOUND:", ""));
    }
    console.error("[PUT /api/me/saved/:placeId]", msg || "unknown_error");
    return apiError(500, "server_error", "Could not save this place.");
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ placeId: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return apiError(401, "sign_in_required", "Please sign in to manage saved places.");
    }

    const { placeId } = await context.params;
    const parsedId = uuidParamSchema.safeParse(placeId);
    if (!parsedId.success) {
      return apiError(400, "invalid_input", "Invalid place ID.");
    }

    const repo = getRepository();
    await repo.unsavePlace(user.id, parsedId.data);
    return NextResponse.json({ saved: false, place_id: parsedId.data }, { status: 200 });
  } catch (err) {
    console.error("[DELETE /api/me/saved/:placeId]", err instanceof Error ? err.message : "unknown_error");
    return apiError(500, "server_error", "Could not remove saved place.");
  }
}
