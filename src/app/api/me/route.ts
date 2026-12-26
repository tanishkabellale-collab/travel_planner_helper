import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/db/env";
import { createSupabaseAdminClient } from "@/lib/db/supabase-admin";
import { apiError } from "@/lib/validation";

/**
 * Account deletion endpoint (DPDP readiness).
 * Deletes the authenticated user's Auth record (cascading profiles, saved_places, trips).
 */
export async function DELETE() {
  const user = await getSessionUser();
  if (!user) {
    return apiError(401, "sign_in_required", "Please sign in to delete your account.");
  }

  if (isDemoMode() || user.isDemo) {
    return NextResponse.json(
      {
        deleted: false,
        mode: "demo",
        message:
          "Demo Mode has no persistent user account. Connect Supabase to enable full account deletion.",
      },
      { status: 200 }
    );
  }

  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      return apiError(500, "server_error", "Could not delete account right now.");
    }
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (err) {
    console.error("[DELETE /api/me]", err instanceof Error ? err.message : "unknown_error");
    return apiError(500, "server_error", "Account deletion is not configured on this server.");
  }
}
