import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canAccessAdmin, getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import {
  apiError,
  formatZodError,
  placeTypeSchema,
  uuidParamSchema,
} from "@/lib/validation";

const editPlaceSchema = z
  .object({
    name: z.string().trim().min(2).max(140).optional(),
    address: z.string().trim().max(240).nullable().optional(),
    type: placeTypeSchema.optional(),
  })
  .refine((v) => v.name !== undefined || v.address !== undefined || v.type !== undefined, {
    message: "Provide at least one field to update.",
  });

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return apiError(401, "sign_in_required", "Please sign in as an admin.");
  if (!(await canAccessAdmin(user))) {
    return apiError(403, "not_allowed", "Admin access is required to edit places.");
  }

  const { id } = await context.params;
  const parsedId = uuidParamSchema.safeParse(id);
  if (!parsedId.success) return apiError(400, "invalid_input", "Invalid place ID.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid_input", "Request body must be valid JSON.");
  }
  const parsed = editPlaceSchema.safeParse(body);
  if (!parsed.success) return apiError(400, "invalid_input", formatZodError(parsed.error));

  try {
    const repo = getRepository();
    const item = await repo.updatePlace({
      id: parsedId.data,
      ...parsed.data,
      admin_id: user.id,
    });
    return NextResponse.json({ item, mode: repo.mode }, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("NOT_FOUND:")) {
      return apiError(404, "not_found", msg.replace("NOT_FOUND:", ""));
    }
    return apiError(500, "server_error", "Could not update place.");
  }
}
