import { NextResponse } from "next/server";
import { isCompanionsEnabled } from "@/lib/feature-flags";
import { apiError } from "@/lib/validation";

export async function GET() {
  if (!isCompanionsEnabled()) {
    return apiError(404, "not_found", "Companion matching is disabled.");
  }
  return NextResponse.json({ items: [] }, { status: 200 });
}

export async function POST() {
  if (!isCompanionsEnabled()) {
    return apiError(404, "not_found", "Companion matching is disabled.");
  }
  return apiError(403, "not_allowed", "Companion matching is not yet open.");
}
