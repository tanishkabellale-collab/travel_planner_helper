import { getTripDayCount, getTripLifecycleStatus, type TripRecord } from './planner';

export interface AnalyticsFilters {
  dateFrom?: string;
  dateTo?: string;
  destination?: string;
  status?: '' | 'upcoming' | 'ongoing' | 'completed';
  currency?: string;
  travelStyle?: string;
}

export interface FrequencyEntry {
  label: string;
  count: number;
}

export interface TripAnalyticsSummary {
  totalTrips: number;
  upcomingCount: number;
  ongoingCount: number;
  completedCount: number;
  averageDurationDays: number;
  topDestinations: FrequencyEntry[];
  topTravelStyles: FrequencyEntry[];
  totalPlannedBudget: number;
  averageBudgetPerTrip: number;
  averageBudgetPerTraveller: number;
  primaryCurrency: string;
  hasMixedCurrencies: boolean;
}

function countSorted(values: string[]): FrequencyEntry[] {
  const counts = new Map<string, number>();
  for (const val of values) {
    const key = val.trim();
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function computeTripAnalytics(
  trips: TripRecord[] = [],
  filters: AnalyticsFilters = {},
  todayIso: string = new Date().toISOString().slice(0, 10)
): TripAnalyticsSummary {
  const filtered = trips.filter((t) => {
    if (filters.dateFrom && t.departure_date < filters.dateFrom) return false;
    if (filters.dateTo && t.return_date > filters.dateTo) return false;
    if (
      filters.destination &&
      !`${t.destination_city || ''} ${t.destination_country || ''}`
        .toLowerCase()
        .includes(filters.destination.trim().toLowerCase())
    ) {
      return false;
    }
    if (filters.status && getTripLifecycleStatus(t, todayIso) !== filters.status) return false;
    if (filters.currency && t.primary_currency !== filters.currency) return false;
    if (filters.travelStyle && t.travel_style !== filters.travelStyle) return false;
    return true;
  });

  let upcomingCount = 0;
  let ongoingCount = 0;
  let completedCount = 0;
  let totalDays = 0;
  let totalPlannedBudget = 0;
  let totalTravellers = 0;

  const currencies = new Set<string>();
  const destinations: string[] = [];
  const styles: string[] = [];

  for (const t of filtered) {
    const status = getTripLifecycleStatus(t, todayIso);
    if (status === 'upcoming') upcomingCount += 1;
    else if (status === 'ongoing') ongoingCount += 1;
    else completedCount += 1;

    totalDays += getTripDayCount(t);
    totalPlannedBudget += Number(t.target_budget || 0);
    totalTravellers += Math.max(1, Number(t.travellers_total || 1));
    currencies.add(String(t.primary_currency || 'INR').toUpperCase());
    destinations.push(t.destination_city || t.destination_country || '');
    styles.push(t.travel_style || 'standard');
  }

  const count = filtered.length;
  const primaryCurrency = currencies.size === 1 ? Array.from(currencies)[0] : filters.currency || 'INR';

  return {
    totalTrips: count,
    upcomingCount,
    ongoingCount,
    completedCount,
    averageDurationDays: count > 0 ? Math.round((totalDays / count) * 10) / 10 : 0,
    topDestinations: countSorted(destinations).slice(0, 5),
    topTravelStyles: countSorted(styles).slice(0, 5),
    totalPlannedBudget: Math.round(totalPlannedBudget * 100) / 100,
    averageBudgetPerTrip: count > 0 ? Math.round((totalPlannedBudget / count) * 100) / 100 : 0,
    averageBudgetPerTraveller:
      totalTravellers > 0 ? Math.round((totalPlannedBudget / totalTravellers) * 100) / 100 : 0,
    primaryCurrency,
    hasMixedCurrencies: currencies.size > 1,
  };
}
