export type TrustSignalType =
  | "burst_activity"
  | "duplicate_text"
  | "rating_anomaly"
  | "missing_evidence"
  | "repetitive_activity";

export interface ReviewTrustSignal {
  signalType: TrustSignalType;
  severity: "low" | "medium" | "high";
  reason: string;
}

export interface ReviewSignalInput {
  rating: number;
  body: string;
  visitDate: string | null;
  evidenceCount: number;
  recentPlaceReviews: {
    id?: string;
    body: string;
    rating: number;
    createdAt: string;
  }[];
  userRecentReviewCount24h: number;
}

function normalizeTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2),
  );
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = normalizeTokens(a);
  const setB = normalizeTokens(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Ported from origin/develop:lib/reviews/trust-signals.ts (Prathmesh).
 * Heuristic signals warrant human moderator review — never proof of fake reviews
 * and never automatic bans.
 */
export function evaluateReviewTrustSignals(
  input: ReviewSignalInput,
  nowMs = Date.now(),
): ReviewTrustSignal[] {
  const signals: ReviewTrustSignal[] = [];

  const oneHourAgo = nowMs - 60 * 60 * 1000;
  const burstCount = input.recentPlaceReviews.filter(
    (r) => new Date(r.createdAt).getTime() >= oneHourAgo,
  ).length;
  if (burstCount >= 5) {
    signals.push({
      signalType: "burst_activity",
      severity: "high",
      reason: `${burstCount} reviews were submitted for this place within the last hour. Queued for human review.`,
    });
  }

  const highestSim = input.recentPlaceReviews.reduce((max, r) => {
    const sim = jaccardSimilarity(input.body, r.body);
    return sim > max ? sim : max;
  }, 0);

  if (highestSim >= 0.78) {
    signals.push({
      signalType: "duplicate_text",
      severity: "high",
      reason: `Review wording closely matches another recent submission (${Math.round(highestSim * 100)}% overlap). Requires human verification.`,
    });
  }

  if (input.recentPlaceReviews.length >= 4 && (input.rating === 1 || input.rating === 5)) {
    const avg =
      input.recentPlaceReviews.reduce((sum, r) => sum + r.rating, 0) /
      input.recentPlaceReviews.length;
    if (Math.abs(input.rating - avg) >= 2.5) {
      signals.push({
        signalType: "rating_anomaly",
        severity: "medium",
        reason: `Rating (${input.rating}/5) differs sharply from the recent average (${avg.toFixed(1)}/5). Flagged for context check.`,
      });
    }
  }

  if (input.visitDate) {
    const visitMs = new Date(`${input.visitDate}T00:00:00`).getTime();
    if (!Number.isNaN(visitMs) && visitMs > nowMs + 24 * 60 * 60 * 1000) {
      signals.push({
        signalType: "missing_evidence",
        severity: "medium",
        reason: "Visit date is in the future; please verify visit details during moderation.",
      });
    }
  } else if (input.evidenceCount === 0 && (input.rating === 1 || input.rating === 5)) {
    signals.push({
      signalType: "missing_evidence",
      severity: "low",
      reason:
        "Extreme rating submitted without a visit date or supporting evidence. Displayed as unverified unless evidence is provided.",
    });
  }

  if (input.userRecentReviewCount24h >= 4) {
    signals.push({
      signalType: "repetitive_activity",
      severity: "medium",
      reason: `Account submitted ${input.userRecentReviewCount24h} reviews in the past 24 hours. Queued for routine human check.`,
    });
  }

  return signals;
}
