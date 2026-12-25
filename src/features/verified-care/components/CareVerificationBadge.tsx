import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import type { CareVerificationEvidence } from "@/features/verified-care/types";

interface CareVerificationBadgeProps {
  verification: CareVerificationEvidence;
}

export function CareVerificationBadge({ verification }: CareVerificationBadgeProps) {
  let variant: BadgeVariant = "muted";

  // Strictly forbid verified badge styling for stale, expired, pending, or unmatched records.
  if (
    verification.isVerifiedBadgeAllowed &&
    verification.effectiveStatus === "simulated_verified"
  ) {
    variant = "success";
  } else if (verification.effectiveStatus === "pending") {
    variant = "amber";
  } else if (verification.effectiveStatus === "expired" || verification.isStale) {
    variant = "danger";
  }

  return <Badge variant={variant}>{verification.badgeLabel}</Badge>;
}
