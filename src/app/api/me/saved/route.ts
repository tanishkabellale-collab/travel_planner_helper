import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { apiError } from "@/lib/validation";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return apiError(401, "sign_in_required", "Please sign in to see saved places.");
    }
    const repo = getRepository();
    const place_ids = await repo.listSavedPlaceIds(user.id);
    return NextResponse.json({ place_ids, mode: repo.mode }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/me/saved]", err instanceof Error ? err.message : "unknown_error");
    return apiError(500, "server_error", "Could not load saved places.");
  }
}
