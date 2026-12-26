import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { translateMenuText } from "@/lib/providers/translation";
import { checkRateLimit } from "@/lib/rate-limit";
import { apiError, formatZodError } from "@/lib/validation";

const translateBodySchema = z.object({
  text: z.string().trim().min(1, "Enter at least one dish name.").max(600),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rate = checkRateLimit(`translate:${ip}`, 15, 60_000);
  if (!rate.allowed) {
    return apiError(429, "rate_limited", `Too many menu requests. Please wait ${rate.retryAfterSeconds} seconds.`);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid_input", "Request body must be valid JSON.");
  }

  const parsed = translateBodySchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "invalid_input", formatZodError(parsed.error));
  }

  // Note: Menu text and photos are NOT stored or logged.
  const result = translateMenuText(parsed.data.text);
  return NextResponse.json(result, { status: 200 });
}
