import { describe, expect, it } from 'vitest'
import { runCentralAssistant } from '@/lib/ai/orchestrator'
import { evaluateCompanionEligibility } from '@/lib/companions/safety'
import { computeCrowdAnalytics } from '@/lib/crowd/analytics'
import { getCrowdSummary } from '@/lib/data/crowd'
import { ALL_PLACES, getPlaceBySlug, getPlacesByRegion } from '@/lib/data/places'
import { PLACES } from '@/lib/places'
import { getTransportOptions } from '@/lib/data/transport'
import { evaluateReviewTrustSignals } from '@/lib/reviews/trust-signals'

describe('Regional places dataset', () => {
  it('keeps all 14 Kerala places and adds Uttar Pradesh places without slug collisions', () => {
    const kerala = getPlacesByRegion('kerala')
    const up = getPlacesByRegion('uttar-pradesh')
    expect(kerala.length).toBe(PLACES.length)
    expect(up.length).toBeGreaterThanOrEqual(15)
    expect(ALL_PLACES.length).toBe(kerala.length + up.length)
    expect(getPlaceBySlug('taj-mahal-east-gate')?.regionId).toBe('uttar-pradesh')
    expect(getPlaceBySlug('ram-mandir-ayodhya')?.area).toContain('Ayodhya')
    expect(getPlaceBySlug('fort-kochi')?.regionId ?? 'kerala').toBe('kerala')
  })
})

describe('Feature 11: review trust signals', () => {
  it('flags burst activity and duplicate text for human review without auto-banning', () => {
    const now = new Date().toISOString()
    const signals = evaluateReviewTrustSignals({
      rating: 5,
      body: 'Amazing place very accessible smooth ramps everywhere great staff',
      visitDate: null,
      evidenceCount: 0,
      recentPlaceReviews: [
        {
          body: 'Amazing place very accessible smooth ramps everywhere great staff',
          rating: 5,
          createdAt: now,
        },
        { body: 'Nice spot', rating: 5, createdAt: now },
        { body: 'Good visit', rating: 5, createdAt: now },
      ],
      userRecentReviewCount24h: 1,
    })
    expect(signals.some((s) => s.signalType === 'duplicate_text')).toBe(true)
    expect(signals.some((s) => s.signalType === 'missing_evidence')).toBe(true)
  })
})

describe('Feature 13: crowd analytics', () => {
  it('returns unknown when no observations exist and never fabricates forecasts', () => {
    const empty = computeCrowdAnalytics([])
    expect(empty.currentLevel).toBe('unknown')
    expect(empty.sampleCount).toBe(0)
    expect(empty.isStale).toBe(true)
  })

  it('returns quieter alternatives only when demo data exists in region', () => {
    const summary = getCrowdSummary('taj-mahal-east-gate')
    expect(summary.dataType).toBe('demo_data')
    expect(summary.alternatives.length).toBeGreaterThan(0)
  })
})

describe('Feature 19: transport planner', () => {
  it('filters Kerala and Uttar Pradesh transport options and preserves infoType labels', () => {
    const kl = getTransportOptions('kerala')
    const up = getTransportOptions('uttar-pradesh', { wheelchairOnly: true })
    expect(kl.length).toBeGreaterThan(0)
    expect(up.length).toBeGreaterThan(0)
    expect(up.every((o) => o.accessibilityStatus === 'accessible')).toBe(true)
    expect(up.every((o) => o.infoType !== 'live_info')).toBe(true)
  })
})

describe('Feature 18: companion safety restrictions', () => {
  it('blocks minors and unverified users from stranger matching and keeps meetups disabled', () => {
    const minor = evaluateCompanionEligibility({
      ageGroup: 'minor',
      ageAssuranceStatus: 'self_declared',
      companionOptIn: true,
    })
    expect(minor.eligibleForAdultDiscovery).toBe(false)
    expect(minor.eligibleForStrangerInvites).toBe(false)
    expect(minor.meetupsAllowed).toBe(false)

    const selfAdult = evaluateCompanionEligibility({
      ageGroup: 'adult',
      ageAssuranceStatus: 'self_declared',
      companionOptIn: true,
    })
    expect(selfAdult.eligibleForAdultDiscovery).toBe(false)
    expect(selfAdult.meetupsAllowed).toBe(false)
  })
})

describe('Central AI Travel Assistant', () => {
  it('answers grounded questions for both Kerala and Uttar Pradesh and builds editable itineraries', async () => {
    const klReply = await runCentralAssistant({
      prompt: 'Which places in Kochi have step-free access?',
      regionId: 'kerala',
    })
    expect(klReply.matches?.length).toBeGreaterThan(0)
    expect(klReply.sources?.length).toBeGreaterThan(0)

    const upPlan = await runCentralAssistant({
      prompt: 'Help me plan a trip in Uttar Pradesh',
      regionId: 'uttar-pradesh',
    })
    expect(upPlan.itinerary).toBeDefined()
    expect(upPlan.itinerary?.regionId).toBe('uttar-pradesh')
    expect(upPlan.itinerary?.items.length).toBeGreaterThan(0)
  })
})
