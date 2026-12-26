import { NextRequest, NextResponse } from "next/server";
import { canAccessAdmin, getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import {
  apiError,
  formatZodError,
  reviewReportSchema,
  uuidParamSchema,
} from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return apiError(401, "sign_in_required", "Please sign in as an admin.");
    }
    const allowed = await canAccessAdmin(user);
    if (!allowed) {
      return apiError(403, "not_allowed", "Admin access is required to review reports.");
    }

    const { id } = await context.params;
    const parsedId = uuidParamSchema.safeParse(id);
    if (!parsedId.success) {
      return apiError(400, "invalid_input", "Invalid report ID.");
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiError(400, "invalid_input", "Request body must be valid JSON.");
    }

    const parsed = reviewReportSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(400, "invalid_input", formatZodError(parsed.error));
    }

    const repo = getRepository();
    const updated = await repo.reviewReport({
      report_id: parsedId.data,
      decision: parsed.data.decision,
      reason: parsed.data.reason,
      admin: user,
    });

    return NextResponse.json({ item: updated, mode: repo.mode }, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("NOT_FOUND:")) {
      return apiError(404, "not_found", msg.replace("NOT_FOUND:", ""));
    }
    if (msg.startsWith("NOT_ALLOWED:")) {
      return apiError(403, "not_allowed", msg.replace("NOT_ALLOWED:", ""));
    }
    if (msg.startsWith("INVALID_INPUT:")) {
      return apiError(400, "invalid_input", msg.replace("INVALID_INPUT:", ""));
    }
    console.error("[PATCH /api/admin/reports/:id]", msg || "unknown_error");
    return apiError(500, "server_error", "Could not save your review decision.");
  }
}
