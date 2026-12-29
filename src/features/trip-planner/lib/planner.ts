import type { ItineraryItem, PlannerTrip, TripLifecycle } from "../types";

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function toMinutes(timeStr: string): number | null {
  const m = timeStr.trim().match(TIME_RE);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function getTripLifecycle(
  trip: Pick<PlannerTrip, "departureDate" | "returnDate">,
  todayIso = new Date().toISOString().slice(0, 10),
): TripLifecycle {
  const dep = trip.departureDate.slice(0, 10);
  const ret = trip.returnDate.slice(0, 10);
  if (!dep || !ret) return "upcoming";
  if (ret < todayIso) return "completed";
  if (dep <= todayIso && ret >= todayIso) return "ongoing";
  return "upcoming";
}

export function detectDayOverlaps(items: readonly ItineraryItem[]): Array<{ first: string; second: string }> {
  const timed = items
    .map((item) => ({
      title: item.title,
      start: toMinutes(item.startTime),
      end: toMinutes(item.endTime),
    }))
    .filter((i): i is { title: string; start: number; end: number } => i.start !== null && i.end !== null && i.end > i.start)
    .sort((a, b) => a.start - b.start);

  const overlaps: Array<{ first: string; second: string }> = [];
  for (let i = 0; i < timed.length - 1; i += 1) {
    const cur = timed[i];
    const next = timed[i + 1];
    if (cur && next && next.start < cur.end) {
      overlaps.push({ first: cur.title, second: next.title });
    }
  }
  return overlaps;
}

export function sortDayItems(items: readonly ItineraryItem[]): ItineraryItem[] {
  return [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    const tA = toMinutes(a.startTime);
    const tB = toMinutes(b.startTime);
    if (tA !== null && tB !== null) return tA - tB;
    if (tA !== null) return -1;
    if (tB !== null) return 1;
    return a.title.localeCompare(b.title);
  });
}

export function sumItineraryCost(items: readonly ItineraryItem[]): number {
  let cents = 0;
  for (const item of items) {
    if (Number.isFinite(item.estimatedCost) && item.estimatedCost > 0) {
      cents += Math.round(item.estimatedCost * 100);
    }
  }
  return cents / 100;
}

export function reorderDayItems(
  items: readonly ItineraryItem[],
  itemId: string,
  direction: "up" | "down",
): ItineraryItem[] {
  const sorted = sortDayItems(items);
  const idx = sorted.findIndex((i) => i.id === itemId);
  const target = direction === "up" ? idx - 1 : idx + 1;
  if (idx < 0 || target < 0 || target >= sorted.length) return sorted;
  const next = [...sorted];
  const [moved] = next.splice(idx, 1);
  if (!moved) return sorted;
  next.splice(target, 0, moved);
  return next.map((item, i) => ({ ...item, sortOrder: i }));
}

export const SAMPLE_TRIPS: readonly PlannerTrip[] = [
  {
    id: "sample-pune",
    name: "Pune Heritage Weekend (Sample)",
    destination: "Pune, Maharashtra",
    departureDate: "2027-01-16",
    returnDate: "2027-01-17",
    notes: "Sample itinerary saved on this device only. Edit or delete anytime.",
    items: [
      {
        id: "sp-1",
        dayNumber: 1,
        title: "Morning walk at Shaniwar Wada",
        category: "sightseeing",
        startTime: "08:30",
        endTime: "10:00",
        location: "Kasba Peth",
        estimatedCost: 0,
        status: "planned",
        sortOrder: 0,
      },
      {
        id: "sp-2",
        dayNumber: 1,
        title: "Traditional Maharashtrian thali lunch",
        category: "food",
        startTime: "12:30",
        endTime: "13:45",
        location: "Deccan Gymkhana",
        estimatedCost: 600,
        status: "planned",
        sortOrder: 1,
      },
      {
        id: "sp-3",
        dayNumber: 2,
        title: "Aga Khan Palace visit",
        category: "sightseeing",
        startTime: "09:30",
        endTime: "11:30",
        location: "Kalyani Nagar",
        estimatedCost: 50,
        status: "planned",
        sortOrder: 0,
      },
    ],
  },
];
