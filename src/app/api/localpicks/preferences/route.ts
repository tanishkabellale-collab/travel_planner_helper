import {
  getUserLocalPickPreferences,
  upsertUserLocalPickPreferences,
} from "@/features/localpicks/lib/localpicks-repository";
import {
  parseJsonBody,
  validatePreferencesInput,
} from "@/features/localpicks/lib/localpicks-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const preferences = await getUserLocalPickPreferences();
    return apiSuccess(
      { preferences },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const input = validatePreferencesInput(body);
    const preferences = await upsertUserLocalPickPreferences(input);

    return apiSuccess(
      { preferences },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}
