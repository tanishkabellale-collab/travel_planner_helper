/**
 * Lightweight, privacy-safe client snapshot cache for Dhruv's 5 travel utilities.
 * Stores ONLY public reference snapshots (never personal location or payment creds)
 * so travellers can still read their last fetched FX rates or visa checklist offline.
 */
export interface OfflineSnapshot<T> {
  key: string;
  data: T;
  cachedAt: string;
}

const PREFIX = "safargo_dhruv_cache_v1:";

export const OFFLINE_CACHE_KEYS = {
  fx: "fx_latest",
  visa: "visa_last_checklist",
  flight: "flight_last_rule",
  insurance: "insurance_pinned_uin",
} as const;

export function saveOfflineSnapshot<T>(
  key: string,
  data: T,
  storage: Pick<Storage, "setItem"> | null = typeof window !== "undefined"
    ? window.localStorage
    : null,
  nowIso: string = new Date().toISOString(),
): OfflineSnapshot<T> | null {
  if (!storage) return null;
  const payload: OfflineSnapshot<T> = { key, data, cachedAt: nowIso };
  try {
    storage.setItem(`${PREFIX}${key}`, JSON.stringify(payload));
    return payload;
  } catch {
    return null;
  }
}

export function readOfflineSnapshot<T>(
  key: string,
  storage: Pick<Storage, "getItem"> | null = typeof window !== "undefined"
    ? window.localStorage
    : null,
): OfflineSnapshot<T> | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineSnapshot<T>>;
    if (!parsed || typeof parsed.cachedAt !== "string" || !("data" in parsed)) {
      return null;
    }
    return {
      key: typeof parsed.key === "string" ? parsed.key : key,
      data: parsed.data as T,
      cachedAt: parsed.cachedAt,
    };
  } catch {
    return null;
  }
}

export function clearOfflineSnapshots(
  storage: Pick<Storage, "removeItem"> | null = typeof window !== "undefined"
    ? window.localStorage
    : null,
): void {
  if (!storage) return;
  for (const key of Object.values(OFFLINE_CACHE_KEYS)) {
    try {
      storage.removeItem(`${PREFIX}${key}`);
    } catch {
      // Ignore restricted storage
    }
  }
}

export function formatSnapshotDate(iso: string | null | undefined): string {
  if (!iso) return "Not cached yet";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "Unknown date";
  return new Date(ms).toISOString().slice(0, 10);
}
