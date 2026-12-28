import { getPlaceBySlug, getPlacesByRegion } from '@/lib/data/places'
import type { CrowdSummary, QuieterAlternative } from '@/lib/types'

const DEMO_CROWD_RECORDS: Record<string, Omit<CrowdSummary, 'placeSlug' | 'alternatives'>> = {
  'fort-kochi': {
    currentLevel: 'moderate',
    dataType: 'demo_data',
    estimatedWaitMinutes: null,
    busyPeriods: ['Evening (17:00–21:00)'],
    quietPeriods: ['Early morning (06:00–10:00)'],
    forecastNotes: 'Demo pattern only: sunset at the Chinese fishing nets draws larger crowds.',
    sourceLabel: 'Demo data · Prototype sample pattern',
    sampleCount: 0,
    lastUpdated: '2026-02-01T09:00:00Z',
    isStale: false,
  },
  'mattancherry-palace': {
    currentLevel: 'moderate',
    dataType: 'demo_data',
    estimatedWaitMinutes: null,
    busyPeriods: ['Late morning (10:00–13:00)'],
    quietPeriods: ['Early morning (06:00–10:00)', 'Afternoon (13:00–17:00)'],
    forecastNotes: 'Demo pattern only: tour groups often arrive mid-morning.',
    sourceLabel: 'Demo data · Prototype sample pattern',
    sampleCount: 0,
    lastUpdated: '2026-02-01T09:00:00Z',
    isStale: false,
  },
  'cherai-beach': {
    currentLevel: 'low',
    dataType: 'demo_data',
    estimatedWaitMinutes: null,
    busyPeriods: ['Evening (17:00–21:00)'],
    quietPeriods: ['Early morning (06:00–10:00)', 'Afternoon (13:00–17:00)'],
    forecastNotes: 'Demo pattern only: long shoreline stays spacious outside weekend evenings.',
    sourceLabel: 'Demo data · Prototype sample pattern',
    sampleCount: 0,
    lastUpdated: '2026-02-01T09:00:00Z',
    isStale: false,
  },
  'taj-mahal-east-gate': {
    currentLevel: 'high',
    dataType: 'demo_data',
    estimatedWaitMinutes: null,
    busyPeriods: ['Late morning (10:00–13:00)', 'Afternoon (13:00–17:00)'],
    quietPeriods: ['Early morning (06:00–10:00)'],
    forecastNotes: 'Demo pattern only: East Gate sunrise entry is typically calmer than midday.',
    sourceLabel: 'Demo data · Prototype sample pattern',
    sampleCount: 0,
    lastUpdated: '2026-02-10T09:00:00Z',
    isStale: false,
  },
  'kashi-vishwanath-corridor': {
    currentLevel: 'high',
    dataType: 'demo_data',
    estimatedWaitMinutes: null,
    busyPeriods: ['Early morning (06:00–10:00)', 'Evening (17:00–21:00)'],
    quietPeriods: ['Afternoon (13:00–17:00)'],
    forecastNotes: 'Demo pattern only: aarti timings bring high visitor density.',
    sourceLabel: 'Demo data · Prototype sample pattern',
    sampleCount: 0,
    lastUpdated: '2026-02-05T09:00:00Z',
    isStale: false,
  },
  'bara-imambara-lucknow': {
    currentLevel: 'low',
    dataType: 'demo_data',
    estimatedWaitMinutes: null,
    busyPeriods: ['Afternoon (13:00–17:00)'],
    quietPeriods: ['Early morning (06:00–10:00)', 'Late morning (10:00–13:00)'],
    forecastNotes: 'Demo pattern only: spacious outer courtyards remain calm on weekday mornings.',
    sourceLabel: 'Demo data · Prototype sample pattern',
    sampleCount: 0,
    lastUpdated: '2026-01-30T09:00:00Z',
    isStale: false,
  },
  'sarnath-stupa': {
    currentLevel: 'low',
    dataType: 'demo_data',
    estimatedWaitMinutes: null,
    busyPeriods: ['Late morning (10:00–13:00)'],
    quietPeriods: ['Early morning (06:00–10:00)', 'Afternoon (13:00–17:00)'],
    forecastNotes: 'Demo pattern only: spacious archaeological park stays calm compared to central Varanasi.',
    sourceLabel: 'Demo data · Prototype sample pattern',
    sampleCount: 0,
    lastUpdated: '2026-02-08T09:00:00Z',
    isStale: false,
  },
}

function findDemoAlternatives(placeSlug: string): QuieterAlternative[] {
  const current = getPlaceBySlug(placeSlug)
  if (!current) return []
  const region = current.regionId ?? 'kerala'
  const candidates = getPlacesByRegion(region).filter((p) => p.slug !== placeSlug)
  const alts: QuieterAlternative[] = []
  for (const candidate of candidates) {
    const demo = DEMO_CROWD_RECORDS[candidate.slug]
    if (!demo || (demo.currentLevel !== 'low' && demo.currentLevel !== 'moderate')) continue
    alts.push({
      slug: candidate.slug,
      name: candidate.name,
      area: candidate.area,
      crowdLevel: demo.currentLevel,
      dataType: 'demo_data',
      reason: `Demo data indicates ${demo.currentLevel} crowd levels in ${candidate.area} (${demo.quietPeriods[0] ?? 'calmer hours'}).`,
    })
    if (alts.length >= 2) break
  }
  return alts
}

export function getCrowdSummary(placeSlug: string): CrowdSummary {
  const base = DEMO_CROWD_RECORDS[placeSlug] ?? {
    currentLevel: 'unknown' as const,
    dataType: 'community_report' as const,
    estimatedWaitMinutes: null,
    busyPeriods: [],
    quietPeriods: [],
    forecastNotes: 'Insufficient crowd observations recorded for this place yet.',
    sourceLabel: 'No crowd observations on record',
    sampleCount: 0,
    lastUpdated: null,
    isStale: true,
  }

  return {
    placeSlug,
    ...base,
    alternatives:
      base.currentLevel === 'high' || base.currentLevel === 'very_high'
        ? findDemoAlternatives(placeSlug)
        : [],
  }
}
