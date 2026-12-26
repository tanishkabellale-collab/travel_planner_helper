import type { LocalPickCrowdLevel } from "@/features/localpicks/types";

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
