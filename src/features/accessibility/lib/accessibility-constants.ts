export type AccessibilityStatus =
  "verified" | "provider" | "community" | "not-verified" | "unknown" | "recheck";

export type AccessibilityGroupId = "mobility" | "vision" | "hearing" | "sensory";

export interface AccessibilityCriterion {
  key: string;
  label: string;
  group: AccessibilityGroupId;
}

export const ACCESSIBILITY_DEMO_NOTICE =
  "Demonstration data: accessibility attributes in this prototype are sample records created for design review. None represent independently verified real-world audits.";

export const ACCESSIBILITY_STATUS_META: Record<
  AccessibilityStatus,
  { label: string; description: string; variant: "success" | "navy" | "amber" | "danger" | "muted" }
> = {
  verified: {
    label: "Verified",
    description: "Checked against evidence on file (in demo mode, sample only).",
    variant: "success",
  },
  provider: {
    label: "Provider Reported",
    description: "Shared by venue or operator — not independently audited.",
    variant: "navy",
  },
  community: {
    label: "Community Reported",
    description: "Submitted by travellers — helpful context, not independently verified.",
    variant: "amber",
  },
  "not-verified": {
    label: "Not Verified",
    description: "Unconfirmed claim requiring evidence or on-site verification.",
    variant: "muted",
  },
  unknown: {
    label: "Unknown",
    description: "No accessibility information recorded yet.",
    variant: "muted",
  },
  recheck: {
    label: "Needs Recheck",
    description: "Previous report may be outdated or contradicted.",
    variant: "danger",
  },
};

export const ACCESSIBILITY_CRITERIA: readonly AccessibilityCriterion[] = [
  { key: "step-free", label: "Step-free entrance", group: "mobility" },
  { key: "ramp", label: "Ramp access", group: "mobility" },
  { key: "lift", label: "Lift / elevator", group: "mobility" },
  { key: "parking", label: "Accessible parking", group: "mobility" },
  { key: "toilet", label: "Accessible restroom", group: "mobility" },
  { key: "seating", label: "Rest seating available", group: "mobility" },
  { key: "doorway", label: "Wide doorway clearance", group: "mobility" },
  { key: "braille", label: "Braille signage", group: "vision" },
  { key: "audio", label: "Audio guide / announcements", group: "vision" },
  { key: "tactile", label: "Tactile paving", group: "vision" },
  { key: "contrast", label: "High-contrast signage", group: "vision" },
  { key: "visual-alerts", label: "Visual alerts", group: "hearing" },
  { key: "sign-language", label: "Sign language support", group: "hearing" },
  { key: "hearing-loop", label: "Hearing loop", group: "hearing" },
  { key: "quiet", label: "Quiet zone available", group: "sensory" },
  { key: "sensory-info", label: "Sensory advisory notes", group: "sensory" },
  { key: "clear-signage", label: "Clear wayfinding signage", group: "sensory" },
];
