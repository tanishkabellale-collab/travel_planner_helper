'use client'

import { usePathname } from 'next/navigation'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getPlaceBySlug } from '@/lib/data/places'
import type {
  AgeAssuranceStatus,
  AgeGroup,
  LocalProfile,
  NativeStateOption,
  RegionId,
  ThemePreference,
} from '@/lib/types'

const PROFILE_STORAGE_KEY = 'travelerly-profile-v1'

export const REGION_META: Record<
  RegionId,
  { id: RegionId; name: string; shortName: string; tagline: string; cities: string[] }
> = {
  kerala: {
    id: 'kerala',
    name: 'Kerala',
    shortName: 'KL',
    tagline: 'Backwaters, heritage quarters & coastal towns',
    cities: ['Kochi', 'Alappuzha', 'Kovalam'],
  },
  'uttar-pradesh': {
    id: 'uttar-pradesh',
    name: 'Uttar Pradesh',
    shortName: 'UP',
    tagline: 'Varanasi, Agra, Lucknow, Ayodhya, Mathura & Prayagraj',
    cities: ['Varanasi', 'Agra', 'Lucknow', 'Ayodhya', 'Mathura', 'Prayagraj'],
  },
}

const DEFAULT_PROFILE: LocalProfile = {
  displayName: 'Guest Traveller',
  email: '',
  nativeState: 'kerala',
  activeDestinationState: 'kerala',
  preferredTheme: 'auto',
  autoSwitchDestinationTheme: true,
  ageGroup: 'unknown',
  ageAssuranceStatus: 'unverified',
  companionOptIn: false,
  createdAt: '2026-12-27T00:00:00.000Z',
}

interface RegionContextValue {
  profile: LocalProfile
  nativeState: NativeStateOption
  activeDestinationState: RegionId
  preferredTheme: ThemePreference
  autoSwitchDestinationTheme: boolean
  effectiveThemeRegion: RegionId
  setNativeState: (region: NativeStateOption) => void
  setActiveDestinationState: (region: RegionId) => void
  setPreferredTheme: (theme: ThemePreference) => void
  setAutoSwitchDestinationTheme: (enabled: boolean) => void
  updateProfile: (patch: Partial<Pick<LocalProfile, 'displayName' | 'email' | 'ageGroup' | 'companionOptIn'>>) => void
  resetProfile: () => void
}

const RegionContext = createContext<RegionContextValue | null>(null)

function isValidRegion(v: unknown): v is RegionId {
  return v === 'kerala' || v === 'uttar-pradesh'
}

function isValidNativeState(v: unknown): v is NativeStateOption {
  return v === 'kerala' || v === 'uttar-pradesh' || v === 'other'
}

function isValidTheme(v: unknown): v is ThemePreference {
  return v === 'auto' || v === 'kerala' || v === 'uttar-pradesh'
}

function parseProfile(raw: string | null): LocalProfile | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<LocalProfile>
    return {
      displayName: typeof parsed.displayName === 'string' && parsed.displayName.trim() ? parsed.displayName : DEFAULT_PROFILE.displayName,
      email: typeof parsed.email === 'string' ? parsed.email : '',
      nativeState: isValidNativeState(parsed.nativeState) ? parsed.nativeState : 'kerala',
      activeDestinationState: isValidRegion(parsed.activeDestinationState) ? parsed.activeDestinationState : 'kerala',
      preferredTheme: isValidTheme(parsed.preferredTheme) ? parsed.preferredTheme : 'auto',
      autoSwitchDestinationTheme: typeof parsed.autoSwitchDestinationTheme === 'boolean' ? parsed.autoSwitchDestinationTheme : true,
      ageGroup: parsed.ageGroup === 'minor' || parsed.ageGroup === 'adult' ? parsed.ageGroup : 'unknown',
      ageAssuranceStatus:
        parsed.ageAssuranceStatus === 'moderator_verified' || parsed.ageAssuranceStatus === 'self_declared'
          ? parsed.ageAssuranceStatus
          : 'unverified',
      companionOptIn: parsed.ageGroup === 'minor' ? false : Boolean(parsed.companionOptIn),
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : DEFAULT_PROFILE.createdAt,
    }
  } catch {
    return null
  }
}

export function RegionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [profile, setProfile] = useState<LocalProfile>(DEFAULT_PROFILE)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const parsed = parseProfile(window.localStorage.getItem(PROFILE_STORAGE_KEY))
        if (parsed) setProfile(parsed)
      } catch {
        // Storage unavailable
      }
      setHydrated(true)
    })

    const onStorage = (event: StorageEvent) => {
      if (event.key !== PROFILE_STORAGE_KEY) return
      const parsed = parseProfile(event.newValue)
      if (parsed) setProfile(parsed)
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
    } catch {
      // Ignore storage errors
    }
  }, [profile, hydrated])

  const effectiveThemeRegion: RegionId = useMemo(() => {
    if (profile.preferredTheme !== 'auto') return profile.preferredTheme
    const nativeVisual: RegionId = profile.nativeState === 'uttar-pradesh' ? 'uttar-pradesh' : 'kerala'
    if (pathname === '/') return nativeVisual
    if (!profile.autoSwitchDestinationTheme) return nativeVisual
    if (pathname.startsWith('/places/')) {
      const slug = pathname.slice('/places/'.length).split('/')[0]
      const place = getPlaceBySlug(slug)
      if (place?.regionId) return place.regionId
    }
    return profile.activeDestinationState
  }, [profile.preferredTheme, profile.nativeState, profile.autoSwitchDestinationTheme, profile.activeDestinationState, pathname])

  useEffect(() => {
    document.documentElement.setAttribute('data-region', effectiveThemeRegion)
  }, [effectiveThemeRegion])

  const setNativeState = useCallback((nativeState: NativeStateOption) => {
    setProfile((prev) => ({ ...prev, nativeState }))
  }, [])

  const setActiveDestinationState = useCallback((activeDestinationState: RegionId) => {
    setProfile((prev) => ({ ...prev, activeDestinationState }))
  }, [])

  const setPreferredTheme = useCallback((preferredTheme: ThemePreference) => {
    setProfile((prev) => ({ ...prev, preferredTheme }))
  }, [])

  const setAutoSwitchDestinationTheme = useCallback((autoSwitchDestinationTheme: boolean) => {
    setProfile((prev) => ({ ...prev, autoSwitchDestinationTheme }))
  }, [])

  const updateProfile = useCallback(
    (patch: Partial<Pick<LocalProfile, 'displayName' | 'email' | 'ageGroup' | 'companionOptIn'>>) => {
      setProfile((prev) => {
        const nextAgeGroup: AgeGroup =
          prev.ageGroup === 'minor' ? 'minor' : (patch.ageGroup ?? prev.ageGroup)
        const nextAssurance: AgeAssuranceStatus =
          patch.ageGroup && patch.ageGroup !== prev.ageGroup
            ? 'self_declared'
            : prev.ageAssuranceStatus
        return {
          ...prev,
          ...patch,
          ageGroup: nextAgeGroup,
          ageAssuranceStatus: nextAssurance,
          companionOptIn:
            nextAgeGroup === 'minor' ? false : (patch.companionOptIn ?? prev.companionOptIn),
        }
      })
    },
    [],
  )

  const resetProfile = useCallback(() => {
    setProfile(DEFAULT_PROFILE)
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY)
    } catch {
      // Ignore
    }
  }, [])

  const value = useMemo<RegionContextValue>(
    () => ({
      profile,
      nativeState: profile.nativeState,
      activeDestinationState: profile.activeDestinationState,
      preferredTheme: profile.preferredTheme,
      autoSwitchDestinationTheme: profile.autoSwitchDestinationTheme,
      effectiveThemeRegion,
      setNativeState,
      setActiveDestinationState,
      setPreferredTheme,
      setAutoSwitchDestinationTheme,
      updateProfile,
      resetProfile,
    }),
    [
      profile,
      effectiveThemeRegion,
      setNativeState,
      setActiveDestinationState,
      setPreferredTheme,
      setAutoSwitchDestinationTheme,
      updateProfile,
      resetProfile,
    ],
  )

  return <RegionContext.Provider value={value}>{children}</RegionContext.Provider>
}

export function useRegion(): RegionContextValue {
  const ctx = useContext(RegionContext)
  if (!ctx) throw new Error('useRegion must be used inside RegionProvider')
  return ctx
}
