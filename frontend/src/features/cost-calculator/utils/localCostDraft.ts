/**
 * User-isolated local guest/offline draft persistence for Feature #7.
 * Never leaks unsaved drafts between authenticated accounts.
 */

export const COST_CALC_DRAFT_PREFIX = 'safargo_cost_calc_draft_v1';

export interface StoredCostDraft {
  bundle: Record<string, unknown>;
  savedAt: string;
  fingerprint: string;
  syncState: 'local_draft' | 'dirty';
}

export function getCostDraftStorageKey(userId: string | null | undefined): string {
  const scope = userId && String(userId).trim() ? String(userId).trim() : 'guest';
  return `${COST_CALC_DRAFT_PREFIX}_${scope}`;
}

export function computeCostDraftFingerprint(bundle: unknown): string {
  if (!bundle || typeof bundle !== 'object') return 'empty';
  const b = bundle as {
    trip?: Record<string, unknown>;
    transports?: unknown[];
    accommodations?: unknown[];
    expenses?: unknown[];
  };
  const trip = b.trip || {};
  return [
    String(trip.trip_name || '').trim().toLowerCase(),
    String(trip.destination_country || '').trim().toLowerCase(),
    String(trip.departure_date || ''),
    String(trip.return_date || ''),
    String((b.transports || []).length),
    String((b.accommodations || []).length),
    String((b.expenses || []).length),
  ].join('|');
}

export function readLocalCostDraft(userId: string | null | undefined): StoredCostDraft | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(getCostDraftStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCostDraft>;
    if (!parsed || typeof parsed.bundle !== 'object' || !parsed.bundle) return null;
    return {
      bundle: parsed.bundle as Record<string, unknown>,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      fingerprint: typeof parsed.fingerprint === 'string' ? parsed.fingerprint : '',
      syncState: parsed.syncState === 'dirty' ? 'dirty' : 'local_draft',
    };
  } catch {
    return null;
  }
}

export function writeLocalCostDraft(
  bundle: Record<string, unknown>,
  userId: string | null | undefined,
  syncState: 'local_draft' | 'dirty' = 'local_draft'
): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    const record: StoredCostDraft = {
      bundle,
      savedAt: new Date().toISOString(),
      fingerprint: computeCostDraftFingerprint(bundle),
      syncState,
    };
    localStorage.setItem(getCostDraftStorageKey(userId), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalCostDraft(userId: string | null | undefined): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(getCostDraftStorageKey(userId));
  } catch {
    // ignore storage errors
  }
}
