import { getPlaceBySlug } from './data/places'
import type { ReportSubmission, Trip } from './types'

export interface PersistedState {
  saved: string[]
  compare: string[]
  trips: Trip[]
  reports: ReportSubmission[]
}

type Loose = Record<string, unknown>

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null
const text = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback)
const slugs = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string' && Boolean(getPlaceBySlug(v))))] : []

/** Turns whatever is in browser storage into safe state, dropping broken items. */
export function parseState(raw: string | null, fallback: PersistedState): PersistedState | null {
  if (!raw) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isObject(data)) return null

  const trips = Array.isArray(data.trips)
    ? data.trips.filter(isObject).filter((t) => typeof t.id === 'string').map((t) => ({
        id: text(t.id),
        name: text(t.name, 'Untitled trip'),
        when: text(t.when),
        placeSlugs: slugs(t.placeSlugs),
        createdAt: typeof t.createdAt === 'number' ? t.createdAt : 0,
      }))
    : fallback.trips

  const reports = Array.isArray(data.reports)
    ? data.reports
        .filter(isObject)
        .filter((r) => typeof r.id === 'string' && typeof r.placeSlug === 'string' && Boolean(getPlaceBySlug(r.placeSlug)))
        .map((r) => ({
          id: text(r.id),
          reference: text(r.reference),
          placeSlug: text(r.placeSlug),
          type: (['temporary', 'update', 'missing', 'incorrect'].includes(text(r.type)) ? r.type : 'update') as ReportSubmission['type'],
          area: text(r.area, 'Not sure'),
          description: text(r.description),
          visitDate: typeof r.visitDate === 'string' ? r.visitDate : null,
          photos: Array.isArray(r.photos) ? r.photos.filter((p): p is string => typeof p === 'string') : [],
          contributorName: text(r.contributorName),
          createdAt: typeof r.createdAt === 'number' ? r.createdAt : 0,
          status: 'pending' as const,
        }))
    : []

  return { saved: slugs(data.saved), compare: slugs(data.compare).slice(0, 3), trips, reports }
}
