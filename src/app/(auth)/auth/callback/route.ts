import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "email",
  "recovery",
  "email_change",
]);

function buildLoginRedirect(request: NextRequest, errorCode: string, safeNext: string): URL {
  const url = new URL("/login", request.url);
  url.searchParams.set("error", errorCode);
  if (safeNext !== "/") {
    url.searchParams.set("next", safeNext);
  }
  return url;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const safeNext = sanitizeRedirectPath(searchParams.get("next"), "/");

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(buildLoginRedirect(request, "unconfigured", safeNext));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(safeNext, request.url));
    }
    return NextResponse.redirect(buildLoginRedirect(request, "confirmation_failed", safeNext));
  }

  if (tokenHash && type && ALLOWED_EMAIL_OTP_TYPES.has(type as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      type: type as EmailOtpType,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(new URL(safeNext, request.url));
    }
    return NextResponse.redirect(buildLoginRedirect(request, "confirmation_failed", safeNext));
  }

  return NextResponse.redirect(buildLoginRedirect(request, "confirmation_failed", safeNext));
}
