import { type NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitResponse } from "@/features/shared-dhruv/api-rate-limit";
import { lookupVisaChecklist } from "@/features/visa-checker/lib/visa-lookup";
import type { VisaPurpose, VisaTravelMode } from "@/features/visa-checker/types";

const VALID_MODES = new Set<VisaTravelMode>(["outbound", "inbound", "domestic"]);
const VALID_PURPOSES = new Set<VisaPurpose>(["tourism", "business", "medical"]);

/**
 * Server-side lookup over MEA (122 destinations), MHA India e-Visa (172 nationalities),
 * and curated official ILP records so ~228 KB of raw datasets are not shipped to browsers.
 */
export async function GET(request: NextRequest) {
  const rl = checkRateLimit(request, "visas-lookup", 90, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  const { searchParams } = request.nextUrl;
  const rawMode = (searchParams.get("mode") ?? "").trim() as VisaTravelMode;
  const rawCountry = (searchParams.get("country") ?? "").trim();
  const rawPurpose = (searchParams.get("purpose") ?? "").trim() as VisaPurpose;

  if (!VALID_MODES.has(rawMode)) {
    return NextResponse.json(
      { error: { code: "INVALID_MODE", message: "mode must be outbound, inbound, or domestic." } },
      { status: 400 },
    );
  }
  if (!VALID_PURPOSES.has(rawPurpose)) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PURPOSE",
          message: "purpose must be tourism, business, or medical.",
        },
      },
      { status: 400 },
    );
  }
  if (!rawCountry) {
    return NextResponse.json(
      { error: { code: "MISSING_COUNTRY", message: "country parameter is required." } },
      { status: 400 },
    );
  }

  const result = lookupVisaChecklist(rawMode, rawCountry, rawPurpose);
  if (!result) {
    return NextResponse.json(
      {
        error: {
          code: "NOT_FOUND",
          message: `No official record matched "${rawCountry}".`,
        },
      },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { result },
    {
      headers: {
        ...rl.headers,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    },
  );
}
