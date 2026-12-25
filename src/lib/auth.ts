const DEFAULT_REDIRECT = "/";

/**
 * Validates post-authentication redirect paths to prevent open redirects.
 * Only relative same-origin paths beginning with a single "/" are allowed.
 */
export function sanitizeRedirectPath(
  rawNext: string | null | undefined,
  fallback: string = DEFAULT_REDIRECT,
): string {
  if (!rawNext) {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost" || !parsed.pathname.startsWith("/")) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

interface AuthErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

/**
 * Maps Supabase auth errors into safe, user-facing messages without exposing internals.
 */
export function mapAuthErrorMessage(error: AuthErrorLike | null | undefined): string {
  if (!error) {
    return "Authentication could not be completed. Please try again.";
  }

  const code = error.code?.toLowerCase() ?? "";
  const message = error.message?.toLowerCase() ?? "";

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "Invalid email or password. Please check your credentials and try again.";
  }

  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "Please confirm your email address using the link sent to your inbox before signing in.";
  }

  if (code === "user_already_exists" || message.includes("user already registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }

  if (code === "weak_password" || message.includes("password should be")) {
    return "Password must be at least 8 characters long.";
  }

  if (
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    error.status === 429
  ) {
    return "Too many attempts. Please wait a moment before trying again.";
  }

  if (
    code === "session_expired" ||
    code === "refresh_token_not_found" ||
    message.includes("jwt expired") ||
    message.includes("session")
  ) {
    return "Your session has expired. Please sign in again.";
  }

  return "Unable to complete authentication right now. Please try again.";
}

const AUTH_NOTICE_MAP: Record<string, string> = {
  session_expired: "Your session has expired. Please sign in again.",
  confirmation_failed:
    "The email confirmation link is invalid or has expired. Please request a new confirmation email by signing in or signing up again.",
  unconfigured:
    "Authentication is unavailable because Supabase credentials are not configured in this environment.",
};

export function getAuthNoticeFromCode(code: string | null | undefined): string | null {
  if (!code) {
    return null;
  }
  return AUTH_NOTICE_MAP[code] ?? null;
}
