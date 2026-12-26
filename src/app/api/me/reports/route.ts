import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { apiError } from "@/lib/validation";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return apiError(401, "sign_in_required", "Please sign in to view your reports.");
    }
    const repo = getRepository();
    const items = await repo.listReportsByUser(user.id);
    return NextResponse.json({ items, mode: repo.mode }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/me/reports]", err instanceof Error ? err.message : "unknown_error");
    return apiError(500, "server_error", "Could not load your reports.");
  }
}
