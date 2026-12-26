import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { apiError } from "@/lib/validation";

/**
 * DPDP-aligned user data export: returns only the authenticated user's own data.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return apiError(401, "sign_in_required", "Please sign in to export your data.");
  }

  const repo = getRepository();
  const [savedPlaceIds, reports] = await Promise.all([
    repo.listSavedPlaceIds(user.id),
    repo.listReportsByUser(user.id),
  ]);

  return NextResponse.json(
    {
      exported_at: new Date().toISOString(),
      mode: repo.mode,
      profile: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      saved_place_ids: savedPlaceIds,
      reports,
    },
    {
      status: 200,
      headers: {
        "Content-Disposition": 'attachment; filename="travelerly-my-data.json"',
      },
    }
  );
}
