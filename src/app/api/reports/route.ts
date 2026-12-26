import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { checkRateLimit } from "@/lib/rate-limit";
import { apiError, createReportSchema, formatZodError } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return apiError(401, "sign_in_required", "Please sign in before reporting a change.");
    }

    // Rate limit per user (and IP fallback in demo mode) without logging sensitive location data.
    const forwardedIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const rateKey = `reports:${user.isDemo ? forwardedIp : user.id}`;
    const limit = checkRateLimit(rateKey, 8, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "rate_limited",
            message: `Too many reports sent. Please wait ${limit.retryAfterSeconds} seconds and try again.`,
          },
        },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiError(400, "invalid_input", "Request body must be valid JSON.");
    }

    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(400, "invalid_input", formatZodError(parsed.error));
    }

    const repo = getRepository();
    const report = await repo.createReport({
      ...parsed.data,
      user,
    });

    return NextResponse.json(
      {
        id: report.id,
        status: report.status,
        report,
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("NOT_FOUND:")) {
      return apiError(404, "not_found", msg.replace("NOT_FOUND:", ""));
    }
    console.error("[POST /api/reports]", msg || "unknown_error");
    return apiError(
      500,
      "server_error",
      "Your report was not sent. Check your connection and try again."
    );
  }
}
