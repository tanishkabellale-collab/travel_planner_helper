import { type NextRequest, NextResponse } from "next/server";
import { FLIGHT_OFFICIAL_SOURCES } from "@/features/flight-assist/data/flights-official-data";
import {
  evaluateFlightRights,
  parseFlightQueryParams,
} from "@/features/flight-assist/lib/flight-rules";
import { checkRateLimit, rateLimitResponse } from "@/features/shared-dhruv/api-rate-limit";

/**
 * Deterministic DGCA CAR & baggage rights API (zero external calls, server-validated).
 */
export async function GET(request: NextRequest) {
  const rl = checkRateLimit(request, "flights-rights", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  const { input, hadInvalidParams } = parseFlightQueryParams(request.nextUrl.searchParams);
  if (hadInvalidParams && request.nextUrl.searchParams.get("strict") === "1") {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PARAMS",
          message: "One or more flight query parameters are invalid.",
        },
      },
      { status: 400, headers: rl.headers },
    );
  }

  const result = evaluateFlightRights(input);
  const source = FLIGHT_OFFICIAL_SOURCES[result.sourceId];

  return NextResponse.json(
    { input, hadInvalidParams, result, source },
    {
      headers: {
        ...rl.headers,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    },
  );
}
