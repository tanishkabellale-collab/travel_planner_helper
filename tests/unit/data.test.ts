import { describe, expect, it } from 'vitest'
import { filterPlaces, getAttribute, placeHasPositive } from '@/lib/accessibility'
import { PLACES, getPlace } from '@/lib/places'
import { parseState } from '@/lib/storage'

describe('filters', () => {
  it('requires every ticked need', () => {
    expect(filterPlaces(PLACES, { filters: ['braille', 'sign-language'] })).toEqual([])
    for (const place of filterPlaces(PLACES, { filters: ['seating', 'quiet'] })) {
      expect(placeHasPositive(place, 'seating') && placeHasPositive(place, 'quiet')).toBe(true)
    }
  })
  it('does not treat street parking as accessible parking', () => {
    expect(getAttribute(getPlace('cherai-beach')!, 'parking')?.availability).toBe('not-available')
    expect(filterPlaces(PLACES, { filters: ['parking'] }).map((p) => p.slug)).not.toContain('cherai-beach')
  })
})

describe('saved data', () => {
  const fallback = { saved: [], compare: [], trips: [], reports: [] }
  it('drops broken items instead of crashing', () => {
    const state = parseState('{"trips":[null,{"id":"x"}],"reports":[null],"saved":["nope","fort-kochi"]}', fallback)!
    expect(state.trips).toEqual([{ id: 'x', name: 'Untitled trip', when: '', placeSlugs: [], createdAt: 0 }])
    expect(state.reports).toEqual([])
    expect(state.saved).toEqual(['fort-kochi'])
  })
  it('ignores unreadable data', () => {
    expect(parseState('{', fallback)).toBeNull()
  })
})
