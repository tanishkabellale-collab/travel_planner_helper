import { AppError, apiError, apiSuccess } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return apiSuccess({ signedOut: true });
    }

    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new AppError({
        code: "EXTERNAL_SERVICE_ERROR",
        message: "Unable to sign out right now.",
        status: 500,
        expose: false,
        cause: error,
      });
    }

    return apiSuccess({ signedOut: true });
  } catch (error) {
    return apiError(error);
  }
}
