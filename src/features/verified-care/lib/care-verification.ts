import type {
  CareMatchStatus,
  CareVerificationEvidence,
  CareVerificationRow,
  CareVerificationStatus,
} from "@/features/verified-care/types";

export const VERIFICATION_CLINICAL_DISCLAIMER =
  "Registration or demo verification checks reflect identity/listing evidence only—not clinical quality or treatment outcomes.";

export const STALE_EVIDENCE_MAX_AGE_DAYS = 180;

const VALID_STATUSES = new Set<CareVerificationStatus>([
  "simulated_verified",
  "pending",
  "unverified",
  "expired",
]);

const VALID_MATCH_STATUSES = new Set<CareMatchStatus>([
  "demo_match",
  "pending_review",
  "unmatched",
  "stale_recheck_required",
]);

function normalizeStatus(raw: string | undefined): CareVerificationStatus {
  if (raw && VALID_STATUSES.has(raw as CareVerificationStatus)) {
    return raw as CareVerificationStatus;
  }
  return "unverified";
}

function normalizeMatchStatus(
  raw: string | undefined,
  status: CareVerificationStatus,
): CareMatchStatus {
  if (raw && VALID_MATCH_STATUSES.has(raw as CareMatchStatus)) {
    return raw as CareMatchStatus;
  }
  if (status === "simulated_verified") return "demo_match";
  if (status === "pending") return "pending_review";
  if (status === "expired") return "stale_recheck_required";
  return "unmatched";
}

export function isEvidenceStale(
  lastCheckedAtIso: string,
  referenceDateIso = "2026-12-25T23:59:59+05:30",
): boolean {
  const checkedMs = Date.parse(lastCheckedAtIso);
  const referenceMs = Date.parse(referenceDateIso);
  if (Number.isNaN(checkedMs) || Number.isNaN(referenceMs)) {
    return true;
  }
  const ageDays = (referenceMs - checkedMs) / (1000 * 60 * 60 * 24);
  return ageDays > STALE_EVIDENCE_MAX_AGE_DAYS;
}

export function evaluateVerificationEvidence(
  input: {
    status: string;
    source?: string;
    matchStatus?: string;
    reviewerLabel?: string;
    lastCheckedAt?: string;
    notes?: string;
    isSynthetic?: boolean;
    isDemo?: boolean;
  },
  referenceDateIso = "2026-12-25T23:59:59+05:30",
): CareVerificationEvidence {
  const rawStatus = normalizeStatus(input.status);
  const matchStatus = normalizeMatchStatus(input.matchStatus, rawStatus);
  const lastCheckedAt = input.lastCheckedAt || "2026-12-25T10:00:00+05:30";
  const agedOut = isEvidenceStale(lastCheckedAt, referenceDateIso);
  const isStale = rawStatus === "expired" || matchStatus === "stale_recheck_required" || agedOut;

  // Never show a verified badge for unmatched, pending, unverified, or stale/expired evidence.
  let effectiveStatus: CareVerificationStatus = rawStatus;
  if (isStale) {
    effectiveStatus = "expired";
  } else if (rawStatus === "simulated_verified" && matchStatus === "unmatched") {
    effectiveStatus = "unverified";
  }

  const isVerifiedBadgeAllowed =
    effectiveStatus === "simulated_verified" && matchStatus === "demo_match" && !isStale;

  let badgeLabel = "Unverified";
  let explanation = "No verification evidence available.";

  if (effectiveStatus === "simulated_verified" && isVerifiedBadgeAllowed) {
    badgeLabel = "Simulated Verified";
    explanation = "Fictional demo record marked verified under mock screening rules.";
  } else if (effectiveStatus === "pending") {
    badgeLabel = "Pending Review";
    explanation = "Evidence packet submitted in demo queue; not yet reviewed.";
  } else if (effectiveStatus === "expired") {
    badgeLabel = "Expired — Recheck Required";
    explanation = agedOut
      ? "Last check is older than 180 days; recheck required before showing verified status."
      : "Prior demo verification expired and requires rechecking.";
  } else {
    badgeLabel = "Unverified";
    explanation = "Record is unmatched or lacks sufficient evidence.";
  }

  return {
    rawStatus,
    effectiveStatus,
    matchStatus,
    source: input.source?.trim() || "synthetic_demo",
    reviewerLabel: input.reviewerLabel?.trim() || "Demo Compliance Reviewer",
    lastCheckedAt,
    isStale,
    isVerifiedBadgeAllowed,
    badgeLabel,
    explanation,
    disclaimer: VERIFICATION_CLINICAL_DISCLAIMER,
    notes: input.notes?.trim() || explanation,
    isSynthetic: input.isSynthetic ?? true,
    isDemo: input.isDemo ?? true,
  };
}

export function mapVerificationRowToEvidence(
  doctorStatus: string,
  row: CareVerificationRow | undefined,
  referenceDateIso?: string,
): CareVerificationEvidence {
  return evaluateVerificationEvidence(
    {
      status: row?.status ?? doctorStatus,
      source: row?.source ?? "synthetic_demo",
      matchStatus: row?.match_status,
      reviewerLabel: row?.reviewer_label,
      lastCheckedAt: row?.last_checked_at,
      notes: row?.notes,
      isSynthetic: row?.is_synthetic ?? true,
      isDemo: row?.is_demo ?? true,
    },
    referenceDateIso,
  );
}
