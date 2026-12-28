'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useRegion } from '@/components/region-provider'
import { evaluateReviewTrustSignals } from '@/lib/reviews/trust-signals'
import type {
  CrowdLevel,
  CrowdObservation,
  ModerationStatus,
  PlaceReview,
  RegionId,
  SafetyReport,
  TravelGroup,
  TravelPreferences,
} from '@/lib/types'

const FEATURES_STORAGE_KEY = 'travelerly-features-v1'

interface FeatureStore {
  reviews: PlaceReview[]
  crowdObservations: CrowdObservation[]
  preferences: TravelPreferences
  groups: TravelGroup[]
  blockedIds: string[]
  safetyReports: SafetyReport[]
}

const DEFAULT_PREFS: TravelPreferences = {
  preferredRegion: 'kerala',
  activities: [],
  interests: [],
  groupActivityTypes: [],
  generalDates: '',
  preferredLanguage: '',
  groupSizePref: 'small_2_4',
  accessibilityNotes: '',
  discoverable: false,
}

const DEFAULT_STORE: FeatureStore = {
  reviews: [],
  crowdObservations: [],
  preferences: DEFAULT_PREFS,
  groups: [],
  blockedIds: [],
  safetyReports: [],
}

interface FeatureContextValue extends FeatureStore {
  submitReview: (input: {
    placeSlug: string
    rating: number
    title: string
    body: string
    visitDate: string | null
    hasEvidence: boolean
  }) => { ok: boolean; error?: string; review?: PlaceReview }
  editReview: (
    id: string,
    patch: { rating: number; title: string; body: string; visitDate: string | null },
  ) => void
  deleteReview: (id: string) => void
  moderateReview: (
    id: string,
    action: ModerationStatus,
    verifyVisit: boolean,
    notes: string,
  ) => void
  submitCrowdObservation: (input: {
    placeSlug: string
    crowdLevel: Exclude<CrowdLevel, 'unknown'>
    observedAt: string
    note: string
  }) => { ok: boolean; error?: string }
  moderateCrowdObservation: (id: string, action: ModerationStatus, notes: string) => void
  savePreferences: (prefs: TravelPreferences) => { ok: boolean; error?: string }
  createGroup: (input: {
    regionId: RegionId
    title: string
    generalDates: string
    description: string
  }) => void
  leaveGroup: (id: string) => void
  blockUser: (userId: string) => void
  submitSafetyReport: (input: {
    targetType: 'user' | 'group' | 'content'
    targetId: string
    reason: string
    details: string
  }) => void
  moderateSafetyReport: (id: string, action: ModerationStatus, notes: string) => void
}

const FeatureDataContext = createContext<FeatureContextValue | null>(null)

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

export function FeatureDataProvider({ children }: { children: ReactNode }) {
  const { profile } = useRegion()
  const [store, setStore] = useState<FeatureStore>(DEFAULT_STORE)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(FEATURES_STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<FeatureStore>
          setStore({
            reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
            crowdObservations: Array.isArray(parsed.crowdObservations) ? parsed.crowdObservations : [],
            preferences: parsed.preferences ? { ...DEFAULT_PREFS, ...parsed.preferences } : DEFAULT_PREFS,
            groups: Array.isArray(parsed.groups) ? parsed.groups : [],
            blockedIds: Array.isArray(parsed.blockedIds) ? parsed.blockedIds : [],
            safetyReports: Array.isArray(parsed.safetyReports) ? parsed.safetyReports : [],
          })
        }
      } catch {
        // Ignore malformed storage
      }
      setHydrated(true)
    })
    return () => window.cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(FEATURES_STORAGE_KEY, JSON.stringify(store))
    } catch {
      // Ignore storage quota errors
    }
  }, [store, hydrated])

  const submitReview = useCallback(
    (input: {
      placeSlug: string
      rating: number
      title: string
      body: string
      visitDate: string | null
      hasEvidence: boolean
    }) => {
      if (input.body.trim().length < 15) {
        return { ok: false, error: 'Review must be at least 15 characters.' }
      }
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000
      const duplicateSamePlace = store.reviews.some(
        (r) => r.placeSlug === input.placeSlug && new Date(r.createdAt).getTime() >= oneDayAgo,
      )
      if (duplicateSamePlace) {
        return {
          ok: false,
          error: 'You already submitted a review for this place today. Edit your existing review instead.',
        }
      }

      const recentForPlace = store.reviews
        .filter((r) => r.placeSlug === input.placeSlug)
        .map((r) => ({ id: r.id, body: r.body, rating: r.rating, createdAt: r.createdAt }))
      const user24h = store.reviews.filter(
        (r) => new Date(r.createdAt).getTime() >= oneDayAgo,
      ).length

      const signals = evaluateReviewTrustSignals({
        rating: input.rating,
        body: input.body,
        visitDate: input.visitDate,
        evidenceCount: input.hasEvidence ? 1 : 0,
        recentPlaceReviews: recentForPlace,
        userRecentReviewCount24h: user24h,
      })

      const now = new Date().toISOString()
      const review: PlaceReview = {
        id: makeId('rev'),
        placeSlug: input.placeSlug,
        authorName: profile.displayName || 'Guest Traveller',
        rating: input.rating,
        title: input.title.trim(),
        body: input.body.trim(),
        visitDate: input.visitDate,
        hasEvidence: input.hasEvidence,
        visitVerified: false,
        moderationStatus: 'pending',
        signals,
        createdAt: now,
        updatedAt: now,
      }

      setStore((prev) => ({ ...prev, reviews: [review, ...prev.reviews] }))
      return { ok: true, review }
    },
    [store.reviews, profile.displayName],
  )

  const editReview = useCallback(
    (id: string, patch: { rating: number; title: string; body: string; visitDate: string | null }) => {
      setStore((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === id
            ? {
                ...r,
                rating: patch.rating,
                title: patch.title.trim(),
                body: patch.body.trim(),
                visitDate: patch.visitDate,
                moderationStatus: 'pending',
                visitVerified: false,
                updatedAt: new Date().toISOString(),
              }
            : r,
        ),
      }))
    },
    [],
  )

  const deleteReview = useCallback((id: string) => {
    setStore((prev) => ({ ...prev, reviews: prev.reviews.filter((r) => r.id !== id) }))
  }, [])

  const moderateReview = useCallback(
    (id: string, action: ModerationStatus, verifyVisit: boolean, notes: string) => {
      setStore((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === id
            ? {
                ...r,
                moderationStatus: action,
                visitVerified: action === 'approved' ? verifyVisit : false,
                moderationNotes: notes,
              }
            : r,
        ),
      }))
    },
    [],
  )

  const submitCrowdObservation = useCallback(
    (input: {
      placeSlug: string
      crowdLevel: Exclude<CrowdLevel, 'unknown'>
      observedAt: string
      note: string
    }) => {
      const obsMs = new Date(input.observedAt).getTime()
      if (Number.isNaN(obsMs) || obsMs > Date.now() + 5 * 60 * 1000) {
        return { ok: false, error: 'Observation time cannot be in the future.' }
      }
      const thirtyMinsAgo = Date.now() - 30 * 60 * 1000
      const dup = store.crowdObservations.some(
        (o) => o.placeSlug === input.placeSlug && new Date(o.createdAt).getTime() >= thirtyMinsAgo,
      )
      if (dup) {
        return {
          ok: false,
          error: 'You already submitted a crowd observation for this place recently.',
        }
      }

      const obs: CrowdObservation = {
        id: makeId('crowd'),
        placeSlug: input.placeSlug,
        crowdLevel: input.crowdLevel,
        observedAt: new Date(obsMs).toISOString(),
        note: input.note.trim(),
        moderationStatus: 'pending',
        createdAt: new Date().toISOString(),
      }
      setStore((prev) => ({ ...prev, crowdObservations: [obs, ...prev.crowdObservations] }))
      return { ok: true }
    },
    [store.crowdObservations],
  )

  const moderateCrowdObservation = useCallback(
    (id: string, action: ModerationStatus, notes: string) => {
      setStore((prev) => ({
        ...prev,
        crowdObservations: prev.crowdObservations.map((o) =>
          o.id === id ? { ...o, moderationStatus: action, moderationNotes: notes } : o,
        ),
      }))
    },
    [],
  )

  const savePreferences = useCallback(
    (prefs: TravelPreferences) => {
      const isVerifiedAdult =
        profile.ageGroup === 'adult' && profile.ageAssuranceStatus === 'moderator_verified'
      if (prefs.discoverable && !isVerifiedAdult) {
        return {
          ok: false,
          error:
            'Only moderator-verified adult accounts can enable companion discovery. Self-declared age cannot bypass this rule.',
        }
      }
      setStore((prev) => ({
        ...prev,
        preferences: { ...prefs, discoverable: isVerifiedAdult ? prefs.discoverable : false },
      }))
      return { ok: true }
    },
    [profile.ageGroup, profile.ageAssuranceStatus],
  )

  const createGroup = useCallback(
    (input: { regionId: RegionId; title: string; generalDates: string; description: string }) => {
      const group: TravelGroup = {
        id: makeId('grp'),
        regionId: input.regionId,
        title: input.title.trim(),
        generalDates: input.generalDates.trim(),
        description: input.description.trim(),
        isFamilySafe: true,
        membersCount: 1,
        createdAt: new Date().toISOString(),
      }
      setStore((prev) => ({ ...prev, groups: [group, ...prev.groups] }))
    },
    [],
  )

  const leaveGroup = useCallback((id: string) => {
    setStore((prev) => ({ ...prev, groups: prev.groups.filter((g) => g.id !== id) }))
  }, [])

  const blockUser = useCallback((userId: string) => {
    setStore((prev) => ({
      ...prev,
      blockedIds: prev.blockedIds.includes(userId) ? prev.blockedIds : [...prev.blockedIds, userId],
    }))
  }, [])

  const submitSafetyReport = useCallback(
    (input: {
      targetType: 'user' | 'group' | 'content'
      targetId: string
      reason: string
      details: string
    }) => {
      const report: SafetyReport = {
        id: makeId('safe'),
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason.trim(),
        details: input.details.trim(),
        moderationStatus: 'pending',
        createdAt: new Date().toISOString(),
      }
      setStore((prev) => ({ ...prev, safetyReports: [report, ...prev.safetyReports] }))
    },
    [],
  )

  const moderateSafetyReport = useCallback(
    (id: string, action: ModerationStatus, notes: string) => {
      setStore((prev) => ({
        ...prev,
        safetyReports: prev.safetyReports.map((r) =>
          r.id === id ? { ...r, moderationStatus: action, moderationNotes: notes } : r,
        ),
      }))
    },
    [],
  )

  const value = useMemo<FeatureContextValue>(
    () => ({
      ...store,
      submitReview,
      editReview,
      deleteReview,
      moderateReview,
      submitCrowdObservation,
      moderateCrowdObservation,
      savePreferences,
      createGroup,
      leaveGroup,
      blockUser,
      submitSafetyReport,
      moderateSafetyReport,
    }),
    [
      store,
      submitReview,
      editReview,
      deleteReview,
      moderateReview,
      submitCrowdObservation,
      moderateCrowdObservation,
      savePreferences,
      createGroup,
      leaveGroup,
      blockUser,
      submitSafetyReport,
      moderateSafetyReport,
    ],
  )

  return <FeatureDataContext.Provider value={value}>{children}</FeatureDataContext.Provider>
}

export function useFeatureData(): FeatureContextValue {
  const ctx = useContext(FeatureDataContext)
  if (!ctx) throw new Error('useFeatureData must be used inside FeatureDataProvider')
  return ctx
}
