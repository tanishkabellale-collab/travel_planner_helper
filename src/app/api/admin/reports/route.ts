import { NextRequest, NextResponse } from "next/server";
import { canAccessAdmin, getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { apiError } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return apiError(401, "sign_in_required", "Please sign in as an admin.");
    }
    const allowed = await canAccessAdmin(user);
    if (!allowed) {
      return apiError(
        403,
        "not_allowed",
        "Admin access is required. In Demo Mode, admin is allowed only on localhost."
      );
    }

    const rawStatus = request.nextUrl.searchParams.get("status") ?? "pending";
    const status =
      rawStatus === "approved" || rawStatus === "rejected" || rawStatus === "all"
        ? rawStatus
        : "pending";

    const repo = getRepository();
    const [items, audit_log] = await Promise.all([
      repo.listAdminReports(status),
      repo.listAuditLogs(),
    ]);

    return NextResponse.json({ items, audit_log, mode: repo.mode }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/admin/reports]", err instanceof Error ? err.message : "unknown_error");
    return apiError(500, "server_error", "Could not load the review queue.");
  }
}
