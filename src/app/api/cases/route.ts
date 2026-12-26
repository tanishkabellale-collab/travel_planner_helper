import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { checkRateLimit } from "@/lib/rate-limit";
import { apiError, formatZodError } from "@/lib/validation";

const createCaseSchema = z.object({
  category: z.enum(["safety", "scam", "data_error", "account", "other"]),
  description: z.string().trim().min(5).max(800),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, "sign_in_required", "Please sign in to view your cases.");
  const repo = getRepository();
  const items = await repo.listCasesForUser(user);
  return NextResponse.json({ items, mode: repo.mode }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, "sign_in_required", "Please sign in to open a support case.");
  const rate = checkRateLimit(`cases:${user.id}`, 6, 60_000);
  if (!rate.allowed) {
    return apiError(429, "rate_limited", `Too many support cases submitted. Please wait ${rate.retryAfterSeconds} seconds.`);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid_input", "Request body must be valid JSON.");
  }
  const parsed = createCaseSchema.safeParse(body);
  if (!parsed.success) return apiError(400, "invalid_input", formatZodError(parsed.error));

  const repo = getRepository();
  const record = await repo.createCase({
    user_id: user.id,
    category: parsed.data.category,
    description: parsed.data.description,
  });
  return NextResponse.json({ item: record, mode: repo.mode }, { status: 201 });
}
