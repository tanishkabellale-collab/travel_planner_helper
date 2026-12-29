export type HelpIncidentCategory =
  | "lost_passport"
  | "theft_robbery"
  | "medical_emergency"
  | "accident"
  | "tourist_scam"
  | "accommodation_issue"
  | "transport_issue"
  | "harassment_safety"
  | "lost_belongings"
  | "other";

export type HelpIncidentSeverity = "low" | "medium" | "high" | "critical";

export interface EscalationGuidance {
  isUrgent: boolean;
  disclaimer: string;
  steps: readonly string[];
  links: readonly { label: string; href: string }[];
}

export interface OfficialEmergencyContact {
  number: string;
  label: string;
  scope: string;
  sourceUrl: string;
}

export interface OfficialConsularPortal {
  region: string;
  label: string;
  url: string;
  note: string;
}
