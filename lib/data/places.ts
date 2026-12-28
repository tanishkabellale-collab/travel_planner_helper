import { PLACES as KERALA_PLACES } from '@/lib/places'
import { UTTAR_PRADESH_PLACES } from '@/lib/places-uttar-pradesh'
import type { Place, RegionId } from '@/lib/types'

export const ALL_PLACES: Place[] = [
  ...KERALA_PLACES.map((p) => ({
    ...p,
    regionId: 'kerala' as const,
    dataOrigin: 'demo' as const,
  })),
  ...UTTAR_PRADESH_PLACES,
]

export function getPlacesByRegion(regionId?: RegionId | 'all'): Place[] {
  if (!regionId || regionId === 'all') return ALL_PLACES
  return ALL_PLACES.filter((place) => (place.regionId ?? 'kerala') === regionId)
}

export function getPlaceBySlug(slug: string): Place | undefined {
  return ALL_PLACES.find((place) => place.slug === slug)
}
