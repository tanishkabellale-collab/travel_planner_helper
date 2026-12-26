/**
 * Feature flags — Companion Matching stays strictly OFF until verification,
 * moderation staffing, and legal advice are complete.
 */
export function isCompanionsEnabled(): boolean {
  return process.env.ENABLE_COMPANIONS === "true";
}
