import type { ItineraryDay, ItineraryItem, TripRecord } from './planner';

export const TRIP_PLANNER_STORAGE_KEY_PREFIX = 'safargo_trip_planner_drafts_v2';

export interface LocalDraftSnapshot {
  trips: TripRecord[];
  daysByTrip: Record<string, ItineraryDay[]>;
  itemsByTrip: Record<string, ItineraryItem[]>;
  updatedAt: string;
}

const EMPTY_SNAPSHOT: LocalDraftSnapshot = {
  trips: [],
  daysByTrip: {},
  itemsByTrip: {},
  updatedAt: '',
};

/**
 * Derives a user-scoped storage key so cached trip drafts never leak
 * across different authenticated accounts on the same browser.
 */
export function getDraftStorageKey(userId?: string | null): string {
  const safeUser = String(userId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return safeUser
    ? `${TRIP_PLANNER_STORAGE_KEY_PREFIX}_user_${safeUser}`
    : `${TRIP_PLANNER_STORAGE_KEY_PREFIX}_guest`;
}

export function readLocalDrafts(userId?: string | null): LocalDraftSnapshot {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...EMPTY_SNAPSHOT };
  }
  try {
    const raw = window.localStorage.getItem(getDraftStorageKey(userId));
    if (!raw) return { ...EMPTY_SNAPSHOT };
    const parsed = JSON.parse(raw) as Partial<LocalDraftSnapshot>;
    return {
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      daysByTrip:
        parsed.daysByTrip && typeof parsed.daysByTrip === 'object' ? parsed.daysByTrip : {},
      itemsByTrip:
        parsed.itemsByTrip && typeof parsed.itemsByTrip === 'object' ? parsed.itemsByTrip : {},
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return { ...EMPTY_SNAPSHOT };
  }
}

export function writeLocalDrafts(
  snapshot: Omit<LocalDraftSnapshot, 'updatedAt'>,
  userId?: string | null
): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    const payload: LocalDraftSnapshot = {
      trips: snapshot.trips,
      daysByTrip: snapshot.daysByTrip,
      itemsByTrip: snapshot.itemsByTrip,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(getDraftStorageKey(userId), JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalDrafts(userId?: string | null): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(getDraftStorageKey(userId));
  } catch {
    // Ignore storage removal errors.
  }
}
