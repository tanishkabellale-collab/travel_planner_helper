export function getTripLifecycleStatus(trip: object, todayIso?: string): string;
export function detectTimeOverlaps(items: readonly object[]): unknown[];
export function sortItineraryItems<T extends object>(items: readonly T[]): T[];
export function reorderItems<T>(items: readonly T[], index: number, direction: "up" | "down"): T[];
export function sumItineraryEstimatedCost(items: readonly object[]): number;
export function mapDestinationToLanguageHint(country?: string): string;
