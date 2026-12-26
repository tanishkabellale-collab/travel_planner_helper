import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { checkRateLimit } from "@/lib/rate-limit";
import { apiError, formatZodError } from "@/lib/validation";

const createTripSchema = z.object({
  title: z.string().trim().min(2).max(120),
  start_date: z.string().trim().max(20).optional().nullable(),
  end_date: z.string().trim().max(20).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, "sign_in_required", "Please sign in to view your trips.");
  const repo = getRepository();
  const items = await repo.listTripsByUser(user.id);
  return NextResponse.json({ items, mode: repo.mode }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, "sign_in_required", "Please sign in to create a trip.");
  const rate = checkRateLimit(`trips:${user.id}`, 12, 60_000);
  if (!rate.allowed) {
    return apiError(429, "rate_limited", `Too many trip requests. Please wait ${rate.retryAfterSeconds} seconds.`);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid_input", "Request body must be valid JSON.");
  }
  const parsed = createTripSchema.safeParse(body);
  if (!parsed.success) return apiError(400, "invalid_input", formatZodError(parsed.error));

  const repo = getRepository();
  const trip = await repo.createTrip({
    user_id: user.id,
    title: parsed.data.title,
    start_date: parsed.data.start_date || null,
    end_date: parsed.data.end_date || null,
    notes: parsed.data.notes || null,
  });
  return NextResponse.json({ item: trip, mode: repo.mode }, { status: 201 });
}
