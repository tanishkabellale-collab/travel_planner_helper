import type { NextRequest } from "next/server";
import {
  listUserSavedExperiences,
  removeUserSavedExperience,
  saveUserExperience,
} from "@/features/localpicks/lib/localpicks-repository";
import { parseJsonBody, parsePositiveIntId } from "@/features/localpicks/lib/localpicks-validation";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const saved = await listUserSavedExperiences();
    return apiSuccess(
      { saved, totalCount: saved.length },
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

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const rawId =
      body && typeof body === "object" ? (body as Record<string, unknown>).experienceId : undefined;
    const experienceId = parsePositiveIntId(rawId, "experienceId");
    const saved = await saveUserExperience(experienceId);

    return apiSuccess(
      { saved },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const queryId = request.nextUrl.searchParams.get("experienceId");
    let rawId: unknown = queryId;
    if (rawId === null) {
      const body = await parseJsonBody(request);
      rawId =
        body && typeof body === "object"
          ? (body as Record<string, unknown>).experienceId
          : undefined;
    }

    const experienceId = parsePositiveIntId(rawId, "experienceId");
    const result = await removeUserSavedExperience(experienceId);

    return apiSuccess(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
