import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/db/repository";
import { answerFromVerifiedFacts } from "@/lib/providers/assistant";
import { checkRateLimit } from "@/lib/rate-limit";
import { apiError, formatZodError } from "@/lib/validation";

const bodySchema = z.object({
  question: z.string().trim().min(2).max(400),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rate = checkRateLimit(`assistant:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return apiError(
      429,
      "rate_limited",
      `Too many assistant questions. Please wait ${rate.retryAfterSeconds} seconds.`
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid_input", "Request body must be valid JSON.");
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return apiError(400, "invalid_input", formatZodError(parsed.error));

  const repo = getRepository();
  const list = await repo.listPlaces({ page: 1, limit: 50 });
  const answer = answerFromVerifiedFacts(parsed.data.question, list.items);

  return NextResponse.json(
    {
      ...answer,
      provider: process.env.AI_API_KEY ? "configured_adapter_ready" : "verified_facts_fallback",
    },
    { status: 200 }
  );
}
