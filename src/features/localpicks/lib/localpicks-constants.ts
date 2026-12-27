import type { LocalPickCrowdLevel, LocalPickStateFilter } from "@/features/localpicks/types";

export const LOCALPICKS_SUPPORTED_STATES: readonly {
  id: LocalPickStateFilter;
  label: string;
  lat: number;
  lng: number;
  zoom: number;
}[] = [
  { id: "all", label: "All States", lat: 22.5, lng: 79.0, zoom: 5 },
  { id: "maharashtra", label: "Maharashtra", lat: 19.3, lng: 75.5, zoom: 6 },
  { id: "assam", label: "Assam", lat: 26.2, lng: 92.9, zoom: 7 },
  { id: "uttar-pradesh", label: "Uttar Pradesh", lat: 26.85, lng: 80.9, zoom: 6 },
  { id: "rajasthan", label: "Rajasthan", lat: 26.5, lng: 73.8, zoom: 6 },
  { id: "himachal-pradesh", label: "Himachal Pradesh", lat: 31.8, lng: 77.1, zoom: 7 },
  { id: "kerala", label: "Kerala", lat: 10.35, lng: 76.27, zoom: 7 },
] as const;

export const LOCALPICKS_VALID_STATE_IDS = new Set<LocalPickStateFilter>(
  LOCALPICKS_SUPPORTED_STATES.map((s) => s.id),
);

export function getLocalPickStateCenter(state: LocalPickStateFilter = "all") {
  return (
    LOCALPICKS_SUPPORTED_STATES.find((s) => s.id === state) ?? {
      id: "all" as const,
      label: "All States",
      lat: 22.5,
      lng: 79.0,
      zoom: 5,
    }
  );
}

export const LOCALPICKS_DEMO_CLOCK_ISO = "2026-12-25T12:00:00Z";
export const LOCALPICKS_CROWD_TTL_DAYS = 30;
export const LOCALPICKS_HOST_RECENT_DAYS = 180;
export const LOCALPICKS_LOW_REVIEW_VOLUME_THRESHOLD = 5;

export const LOCALPICKS_SCORE_WEIGHTS = {
  authenticity: 0.25,
  interestMatch: 0.25,
  crowdPreference: 0.15,
  hostCredibility: 0.15,
  budgetMatch: 0.1,
  distance: 0.1,
} as const;

export const LOCALPICKS_CULTURAL_TAG_NAMES = new Set<string>([
  "traditional",
  "heritage",
  "community",
  "craft",
  "regional-food",
]);

export interface LocalPickAreaPreset {
  id: string;
  label: string;
  area: string;
  lat: number;
  lng: number;
}

export const DEFAULT_LOCALPICKS_ORIGIN: LocalPickAreaPreset = {
  id: "pune",
  label: "Pune Central",
  area: "Pune",
  lat: 18.52,
  lng: 73.86,
};

export const LOCALPICKS_AREA_PRESETS: readonly LocalPickAreaPreset[] = [
  DEFAULT_LOCALPICKS_ORIGIN,
  {
    id: "pimpri-chinchwad",
    label: "Pimpri-Chinchwad",
    area: "Pimpri-Chinchwad",
    lat: 18.633,
    lng: 73.802,
  },
  { id: "wakad", label: "Wakad", area: "Wakad", lat: 18.604, lng: 73.762 },
  { id: "hinjawadi", label: "Hinjawadi", area: "Hinjawadi", lat: 18.593, lng: 73.742 },
  { id: "baner", label: "Baner", area: "Baner", lat: 18.56, lng: 73.78 },
  { id: "lonavala", label: "Lonavala", area: "Lonavala", lat: 18.753, lng: 73.412 },
  { id: "mulshi", label: "Mulshi", area: "Mulshi", lat: 18.534, lng: 73.522 },
];

export const VALID_LOCALPICKS_CROWD_LEVELS = new Set<LocalPickCrowdLevel>([
  "low",
  "moderate",
  "high",
]);

export const LOCALPICKS_SCORE_DISCLAIMER =
  "Scores are deterministic prototype heuristics based on synthetic demo data, not objective measures of cultural authenticity or safety.";

export const LOCALPICKS_SELF_REPORTED_REVIEW_DISCLAIMER =
  "Reviewer type (local vs. visitor) is self-reported unless explicitly verified.";
