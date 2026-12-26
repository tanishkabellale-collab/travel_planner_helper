import type { SafetyOfficialDataset } from "../types";
import { SAFETY_OFFICIAL_RAW } from "./safety-data-raw";

export const SAFETY_RULES_STALE_DAYS = 30;
export const CRIME_STATS_STALE_DAYS = 365;

export const SAFETY_OFFICIAL: SafetyOfficialDataset = SAFETY_OFFICIAL_RAW;
