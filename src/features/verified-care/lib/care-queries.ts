import { filterAndRankCareProviders } from "@/features/verified-care/lib/care-ranking";
import { getVerifiedCareDataSource } from "@/features/verified-care/lib/care-repository";
import { DEFAULT_CARE_ORIGIN, getAreaPreset } from "@/features/verified-care/lib/care-validation";
import type {
  CareProvider,
  CareSearchFilters,
  CareSearchResponse,
  RankedCareProvider,
} from "@/features/verified-care/types";

export async function queryVerifiedCareProviders(
  filters: CareSearchFilters,
): Promise<CareSearchResponse> {
  const dataSource = getVerifiedCareDataSource();
  const radiusMeters = filters.radius === "all" ? undefined : Number(filters.radius) * 1000;
  const catalog = await dataSource.getCatalog({
    lat: filters.originLat,
    lng: filters.originLng,
    radiusMeters,
  });

  const ranked = filterAndRankCareProviders(catalog.providers, filters);

  return {
    ...ranked,
    specialties: catalog.specialties,
    areas: catalog.areas,
    spatialEngine: catalog.spatialEngine,
    demoAnchorDate: catalog.demoAnchorDate,
    timezone: catalog.timezone,
  };
}

export async function queryVerifiedCareProviderById(
  identifier: string,
  filters?: Partial<CareSearchFilters>,
): Promise<{
  provider: RankedCareProvider;
  peerProviders: readonly RankedCareProvider[];
  demoAnchorDate: string;
  timezone: string;
} | null> {
  const dataSource = getVerifiedCareDataSource();
  const catalog = await dataSource.getCatalog();
  const cleanId = identifier.trim();
  const numericId = /^\d+$/.test(cleanId) ? Number(cleanId) : null;
  const rawMatch: CareProvider | undefined = catalog.providers.find(
    (doc) => doc.slug === cleanId || (numericId !== null && doc.id === numericId),
  );

  if (!rawMatch) {
    return null;
  }

  const effectiveOrigin = filters?.area ? getAreaPreset(filters.area) : DEFAULT_CARE_ORIGIN;

  const evalFilters: CareSearchFilters = {
    query: "",
    specialtySlug: "all",
    area: filters?.area ?? effectiveOrigin.id,
    originLat: filters?.originLat ?? effectiveOrigin.lat,
    originLng: filters?.originLng ?? effectiveOrigin.lng,
    radius: "all",
    maxBudgetInr: filters?.maxBudgetInr ?? null,
    includeUnknownFees: true,
    dayOffset: "any",
    timeSlot: "any",
    verificationFilter: "all",
  };

  const rankedAll = filterAndRankCareProviders(catalog.providers, evalFilters);
  const rankedMatch = rankedAll.results.find((item) => item.id === rawMatch.id);
  if (!rankedMatch) {
    return null;
  }

  const peerProviders = rankedAll.results
    .filter(
      (item) => item.id !== rankedMatch.id && item.specialty.slug === rankedMatch.specialty.slug,
    )
    .slice(0, 3);

  return {
    provider: rankedMatch,
    peerProviders,
    demoAnchorDate: catalog.demoAnchorDate,
    timezone: catalog.timezone,
  };
}
