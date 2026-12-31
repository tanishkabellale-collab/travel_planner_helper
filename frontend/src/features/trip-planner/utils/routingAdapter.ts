import type { ItineraryItem } from './planner';

export type RoutingTravelMode = 'driving' | 'walking' | 'cycling' | 'transit';

export interface RouteLegEstimate {
  fromItemId: string;
  toItemId: string;
  fromLocation: string;
  toLocation: string;
  distanceKm: number;
  durationMinutes: number;
  mode: RoutingTravelMode;
  providerName: string;
  attribution?: string;
}

export interface RouteAnalysisResult {
  status: 'ok' | 'unavailable' | 'rate_limited' | 'timeout' | 'error';
  providerName: string;
  attribution: string | null;
  legs: RouteLegEstimate[];
  alternativesCount: number;
  travelTimeConflicts: Array<{
    fromTitle: string;
    toTitle: string;
    availableMinutes: number;
    requiredMinutes: number;
    message: string;
  }>;
  message: string;
}

export interface RoutingProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  readonly attribution: string | null;
  estimateDayRoute(
    items: ItineraryItem[],
    mode: RoutingTravelMode,
    options?: { timeoutMs?: number }
  ): Promise<RouteAnalysisResult>;
}

/**
 * Default adapter used when no verified routing API key/endpoint is configured.
 * Intentionally refuses to estimate road travel time from straight-line distance.
 */
export const unconfiguredRoutingAdapter: RoutingProvider = {
  name: 'none',
  isConfigured: false,
  attribution: null,
  async estimateDayRoute(): Promise<RouteAnalysisResult> {
    return {
      status: 'unavailable',
      providerName: 'none',
      attribution: null,
      legs: [],
      alternativesCount: 0,
      travelTimeConflicts: [],
      message:
        'No verified routing API is configured. Straight-line distance is intentionally not used to fabricate road travel times or transport schedules.',
    };
  },
};

/**
 * Creates a server-proxied routing adapter (e.g. pointing at a Supabase Edge Function
 * that holds the secret routing API key — never placed in frontend code).
 */
export function createEdgeProxyRoutingAdapter({
  endpointUrl,
  providerName = 'Edge Proxy Routing',
  attribution = null,
  accessToken = '',
}: {
  endpointUrl: string;
  providerName?: string;
  attribution?: string | null;
  accessToken?: string;
}): RoutingProvider {
  const cleanUrl = String(endpointUrl || '').trim();
  if (!cleanUrl) return unconfiguredRoutingAdapter;

  return {
    name: providerName,
    isConfigured: true,
    attribution,
    async estimateDayRoute(items, mode, { timeoutMs = 10_000 } = {}) {
      const waypoints = items
        .map((i) => ({ id: i.id, title: i.title, location: String(i.location || '').trim() }))
        .filter((w) => w.location.length > 0);

      if (waypoints.length < 2) {
        return {
          status: 'error',
          providerName,
          attribution,
          legs: [],
          alternativesCount: 0,
          travelTimeConflicts: [],
          message: 'Add at least two activities with locations to analyze routes.',
        };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const res = await fetch(cleanUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({ waypoints, mode }),
          signal: controller.signal,
        });

        if (res.status === 429) {
          return {
            status: 'rate_limited',
            providerName,
            attribution,
            legs: [],
            alternativesCount: 0,
            travelTimeConflicts: [],
            message: 'Routing provider rate limit reached. Please try again shortly.',
          };
        }

        if (!res.ok) {
          return {
            status: 'error',
            providerName,
            attribution,
            legs: [],
            alternativesCount: 0,
            travelTimeConflicts: [],
            message: `Routing service returned HTTP ${res.status}.`,
          };
        }

        const data = (await res.json()) as Partial<RouteAnalysisResult>;
        return {
          status: 'ok',
          providerName: data.providerName || providerName,
          attribution: data.attribution ?? attribution,
          legs: Array.isArray(data.legs) ? data.legs : [],
          alternativesCount: Number(data.alternativesCount || 0),
          travelTimeConflicts: Array.isArray(data.travelTimeConflicts)
            ? data.travelTimeConflicts
            : [],
          message: data.message || 'Route analysis completed.',
        };
      } catch (err) {
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        return {
          status: isTimeout ? 'timeout' : 'error',
          providerName,
          attribution,
          legs: [],
          alternativesCount: 0,
          travelTimeConflicts: [],
          message: isTimeout
            ? 'Routing request timed out.'
            : 'Unable to reach routing service.',
        };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export function createRoutingAdapter(customProvider?: RoutingProvider | null): RoutingProvider {
  if (customProvider && customProvider.isConfigured) {
    return customProvider;
  }
  return unconfiguredRoutingAdapter;
}
