import { NextResponse } from "next/server";
import { z } from "zod";
import { matchEmergencyKeyword } from "@/lib/ml/emergency-keywords";
import { checkRateLimit } from "@/lib/rate-limit";

function clientKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip")?.trim() || "local";
}

const SearchSchema = z.object({
  query: z.string().trim().min(2).max(300),
  top_k: z.number().int().min(1).max(5).optional().default(3),
});

/**
 * Server-side proxy to the optional FastAPI ML service (ML_SERVICE_URL).
 * Browser NEVER calls FastAPI directly.
 * Raw queries are NEVER logged. If ML service is down, returns a safe fallback
 * and still runs the deterministic 112 emergency keyword check.
 */
export async function POST(req: Request) {
  const rl = checkRateLimit(`ml-search:${clientKey(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many search requests. Try again shortly." } },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
      { status: 400 }
    );
  }

  const parsed = SearchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Query must be 2–300 characters." } },
      { status: 400 }
    );
  }

  const emergencyKeyword = matchEmergencyKeyword(parsed.data.query);
  const emergencyOverride = emergencyKeyword
    ? { matched: true, number: "112", keyword: emergencyKeyword }
    : { matched: false };

  const mlUrl = process.env.ML_SERVICE_URL;
  if (!mlUrl) {
    return NextResponse.json(
      {
        found: false,
        available: false,
        message: "ML search service is not configured (set ML_SERVICE_URL on server).",
        results: [],
        emergency_override: emergencyOverride,
      },
      { status: 503 }
    );
  }

  try {
    const upstream = await fetch(`${mlUrl.replace(/\/$/, "")}/v1/rules/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(4000),
    });
    if (!upstream.ok) {
      return NextResponse.json(
        {
          found: false,
          available: false,
          message: "ML search service returned an error. Browse official rule pages directly.",
          results: [],
          emergency_override: emergencyOverride,
        },
        { status: 503 }
      );
    }
    const data = await upstream.json();
    return NextResponse.json({
      ...data,
      available: true,
      emergency_override: emergencyOverride,
    });
  } catch {
    return NextResponse.json(
      {
        found: false,
        available: false,
        message: "ML search service is unreachable. Browse official rule pages directly.",
        results: [],
        emergency_override: emergencyOverride,
      },
      { status: 503 }
    );
  }
}
