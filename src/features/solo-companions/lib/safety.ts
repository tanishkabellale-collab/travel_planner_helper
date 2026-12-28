export type AgeGroup = "minor" | "adult" | "unknown";
export type AgeAssuranceStatus = "unverified" | "pending" | "moderator_verified";

export interface EligibilityInput {
  ageGroup: AgeGroup;
  ageAssuranceStatus: AgeAssuranceStatus;
  companionOptIn: boolean;
}

export interface EligibilityResult {
  eligibleForAdultDiscovery: boolean;
  eligibleForStrangerInvites: boolean;
  meetupsAllowed: false;
  reason: string;
  safeAlternatives: readonly { label: string; href: string }[];
}

const SAFE_ALTERNATIVES = [
  {
    label: "Explore moderated accessibility criteria (/features/accessibility)",
    href: "/features/accessibility",
  },
  {
    label: "Check accessible local transport routes (/features/local-transport)",
    href: "/features/local-transport",
  },
  {
    label: "View official safety helplines (/features/women-safety)",
    href: "/features/women-safety",
  },
] as const;

/**
 * Ported from origin/develop:lib/companions/safety.ts (Prathmesh).
 * Strict child-safety gate: minors and unverified accounts cannot access stranger matching.
 */
export function evaluateCompanionEligibility(input: EligibilityInput): EligibilityResult {
  if (input.ageGroup === "minor") {
    return {
      eligibleForAdultDiscovery: false,
      eligibleForStrangerInvites: false,
      meetupsAllowed: false,
      reason:
        "Accounts under 18 cannot access stranger companion matching, adult meetups, or private stranger messaging.",
      safeAlternatives: SAFE_ALTERNATIVES,
    };
  }

  if (input.ageGroup !== "adult" || input.ageAssuranceStatus !== "moderator_verified") {
    return {
      eligibleForAdultDiscovery: false,
      eligibleForStrangerInvites: false,
      meetupsAllowed: false,
      reason:
        "Adult companion discovery requires moderator-verified age assurance and an active backend. Self-declared age alone is not sufficient.",
      safeAlternatives: SAFE_ALTERNATIVES,
    };
  }

  if (!input.companionOptIn) {
    return {
      eligibleForAdultDiscovery: false,
      eligibleForStrangerInvites: false,
      meetupsAllowed: false,
      reason: "Companion discovery is opt-in. Enable discovery in your preferences to participate.",
      safeAlternatives: SAFE_ALTERNATIVES,
    };
  }

  return {
    eligibleForAdultDiscovery: true,
    eligibleForStrangerInvites: true,
    meetupsAllowed: false,
    reason: "Eligible for opt-in adult companion discovery (real-world meetups remain disabled).",
    safeAlternatives: SAFE_ALTERNATIVES,
  };
}
