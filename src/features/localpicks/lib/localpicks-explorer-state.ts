import type { LocalPickPreferencesInput } from "@/features/localpicks/types";

export interface LocalPickUrlControllerOptions {
  pathname: string;
  initialSearch?: string;
  delayMs?: number;
  replaceUrl: (url: string) => void;
  setTimer?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimer?: (handle: ReturnType<typeof setTimeout>) => void;
}

export interface LocalPickUrlController {
  getLatestSearch: () => string;
  syncExternalSearch: (nextSearch: string) => void;
  updateImmediate: (mutate: (params: URLSearchParams) => void) => string;
  scheduleQuery: (rawValue: string) => void;
  scheduleBudget: (rawValue: string) => void;
  reset: () => string;
  applyPreferences: (prefs: LocalPickPreferencesInput) => string;
  cancelPendingTimers: () => void;
  hasPendingTimers: () => boolean;
}

/**
 * Applies saved user preference values to a URLSearchParams instance.
 */
export function applyPreferencesToSearchParams(
  params: URLSearchParams,
  prefs: LocalPickPreferencesInput,
): void {
  if (prefs.preferredArea) {
    params.set("area", prefs.preferredArea);
  } else {
    params.delete("area");
  }

  if (prefs.preferredTagIds.length > 0) {
    params.set("tags", prefs.preferredTagIds.join(","));
  } else {
    params.delete("tags");
  }

  if (prefs.maxBudgetInr !== null) {
    params.set("maxBudget", String(prefs.maxBudgetInr));
  } else {
    params.delete("maxBudget");
  }

  if (prefs.maxDurationMin !== null) {
    params.set("maxDuration", String(prefs.maxDurationMin));
  } else {
    params.delete("maxDuration");
  }

  if (prefs.crowdPreference === "low") {
    params.delete("crowd");
  } else {
    params.set("crowd", prefs.crowdPreference);
  }

  if (prefs.verifiedOnly) {
    params.set("verifiedOnly", "true");
  } else {
    params.delete("verifiedOnly");
  }

  params.set("radius", String(prefs.radiusMeters));
}

/**
 * Coordinates URL search parameters and imperative search/budget debounce timers
 * so Filter Reset, Load Preferences, Browser Back/Forward, and rapid multi-filter
 * changes never overwrite each other with stale search snapshots.
 */
export function createLocalPickUrlController(
  options: LocalPickUrlControllerOptions,
): LocalPickUrlController {
  const {
    pathname,
    initialSearch = "",
    delayMs = 260,
    replaceUrl,
    setTimer = (fn, ms) => globalThis.setTimeout(fn, ms),
    clearTimer = (handle) => globalThis.clearTimeout(handle),
  } = options;

  let latestSearch = initialSearch;
  let queryTimer: ReturnType<typeof setTimeout> | null = null;
  let budgetTimer: ReturnType<typeof setTimeout> | null = null;

  function formatUrl(search: string): string {
    return search ? `${pathname}?${search}` : pathname;
  }

  function clearQueryTimer(): void {
    if (queryTimer !== null) {
      clearTimer(queryTimer);
      queryTimer = null;
    }
  }

  function clearBudgetTimer(): void {
    if (budgetTimer !== null) {
      clearTimer(budgetTimer);
      budgetTimer = null;
    }
  }

  function cancelPendingTimers(): void {
    clearQueryTimer();
    clearBudgetTimer();
  }

  function updateImmediate(mutate: (params: URLSearchParams) => void): string {
    const next = new URLSearchParams(latestSearch);
    mutate(next);
    const serialized = next.toString();
    latestSearch = serialized;
    replaceUrl(formatUrl(serialized));
    return serialized;
  }

  function scheduleQuery(rawValue: string): void {
    clearQueryTimer();
    queryTimer = setTimer(() => {
      queryTimer = null;
      updateImmediate((next) => {
        const trimmed = rawValue.trim();
        if (trimmed) {
          next.set("q", trimmed);
        } else {
          next.delete("q");
        }
      });
    }, delayMs);
  }

  function scheduleBudget(rawValue: string): void {
    clearBudgetTimer();
    budgetTimer = setTimer(() => {
      budgetTimer = null;
      updateImmediate((next) => {
        const trimmed = rawValue.trim();
        if (trimmed) {
          next.set("maxBudget", trimmed);
        } else {
          next.delete("maxBudget");
        }
      });
    }, delayMs);
  }

  function syncExternalSearch(nextSearch: string): void {
    // Only external navigations (e.g. Browser Back/Forward) diverge from latestSearch.
    if (nextSearch === latestSearch) {
      return;
    }
    cancelPendingTimers();
    latestSearch = nextSearch;
  }

  function reset(): string {
    cancelPendingTimers();
    latestSearch = "";
    replaceUrl(pathname);
    return "";
  }

  function applyPreferences(prefs: LocalPickPreferencesInput): string {
    cancelPendingTimers();
    return updateImmediate((next) => applyPreferencesToSearchParams(next, prefs));
  }

  return {
    getLatestSearch: () => latestSearch,
    syncExternalSearch,
    updateImmediate,
    scheduleQuery,
    scheduleBudget,
    reset,
    applyPreferences,
    cancelPendingTimers,
    hasPendingTimers: () => queryTimer !== null || budgetTimer !== null,
  };
}

/**
 * Tracks monotonic request IDs so out-of-order or aborted API responses
 * cannot overwrite newer results or clear loading state prematurely.
 */
export class SequentialRequestTracker {
  private currentId = 0;

  begin(): number {
    this.currentId += 1;
    return this.currentId;
  }

  isLatest(requestId: number): boolean {
    return requestId === this.currentId;
  }
}
