'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getPlaceBySlug as getPlace } from '@/lib/data/places'
import { parseState, type PersistedState } from '@/lib/storage'
import type { ReportSubmission, Trip } from '@/lib/types'

const STORAGE_KEY = 'travelerly-demo-v1'
const TOAST_MS = 8000

interface Toast {
  id: string
  title: string
  description?: string
  tone: 'success' | 'info' | 'warning'
}

interface AppContextValue extends PersistedState {
  hydrated: boolean
  toasts: Toast[]
  toggleSaved: (slug: string) => void
  toggleCompare: (slug: string) => void
  removeCompare: (slug: string) => void
  clearCompare: () => void
  addPlaceToTrip: (tripId: string, slug: string) => void
  removePlaceFromTrip: (tripId: string, slug: string) => void
  createTrip: (name: string, when: string) => string
  deleteTrip: (tripId: string) => void
  updateTrip: (tripId: string, changes: { name?: string; when?: string }) => void
  movePlace: (tripId: string, slug: string, step: -1 | 1) => void
  addReport: (input: {
    placeSlug: string
    type: ReportSubmission['type']
    area: string
    description: string
    visitDate: string | null
    photos: string[]
    contributorName: string
  }) => ReportSubmission
  pushToast: (toast: Omit<Toast, 'id'>) => void
  dismissToast: (id: string) => void
  holdToast: (id: string) => void
  releaseToast: (id: string) => void
  resetDemo: () => void
}

const DEFAULT_TRIPS: Trip[] = [
  {
    id: 'trip-kerala',
    name: 'Kerala winter escape',
    when: 'December 2026',
    placeSlugs: ['fort-kochi', 'mattancherry-palace'],
    createdAt: 0,
  },
]

const DEFAULT_STATE: PersistedState = {
  saved: [],
  compare: [],
  trips: DEFAULT_TRIPS,
  reports: [],
}

const AppContext = createContext<AppContextValue | null>(null)

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE)
  const [hydrated, setHydrated] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  useEffect(() => {
    const load = (raw: string | null) => {
      const parsed = parseState(raw, DEFAULT_STATE)
      if (parsed) setState(parsed)
    }
    try {
      load(window.localStorage.getItem(STORAGE_KEY))
    } catch {
      // Storage can be unavailable; the session still works.
    }
    // Storage only exists in the browser, so it is read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrated(true)
    // Keep two open tabs from overwriting each other.
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) load(event.newValue)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage can be unavailable in private browsing; the session still works.
    }
  }, [state, hydrated])

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timers.current[id]
    if (timer) {
      clearTimeout(timer)
      delete timers.current[id]
    }
  }, [])

  const pushToast = useCallback(
    (toast: Omit<Toast, 'id'>) => {
      const id = makeId('toast')
      setToasts((current) => [...current.slice(-2), { ...toast, id }])
      timers.current[id] = setTimeout(() => dismissToast(id), TOAST_MS)
    },
    [dismissToast],
  )

  const holdToast = useCallback((id: string) => clearTimeout(timers.current[id]), [])
  const releaseToast = useCallback(
    (id: string) => {
      clearTimeout(timers.current[id])
      timers.current[id] = setTimeout(() => dismissToast(id), TOAST_MS)
    },
    [dismissToast],
  )

  useEffect(() => {
    const pending = timers.current
    return () => {
      Object.values(pending).forEach(clearTimeout)
    }
  }, [])

  const toggleSaved = useCallback(
    (slug: string) => {
      const place = getPlace(slug)
      const isSaved = state.saved.includes(slug)
      pushToast({
        tone: isSaved ? 'info' : 'success',
        title: isSaved ? 'Removed from saved places' : 'Saved for later',
        description: place
          ? isSaved
            ? `${place.name} is no longer in your saved list.`
            : `${place.name} was added to your saved places.`
          : undefined,
      })
      setState((current) => ({
        ...current,
        saved: isSaved
          ? current.saved.filter((item) => item !== slug)
          : current.saved.includes(slug)
            ? current.saved
            : [...current.saved, slug],
      }))
    },
    [state.saved, pushToast],
  )

  const removeCompare = useCallback((slug: string) => {
    setState((current) => ({ ...current, compare: current.compare.filter((item) => item !== slug) }))
  }, [])

  const clearCompare = useCallback(() => {
    setState((current) => ({ ...current, compare: [] }))
  }, [])

  const toggleCompare = useCallback(
    (slug: string) => {
      const place = getPlace(slug)
      if (state.compare.includes(slug)) {
        pushToast({ tone: 'info', title: 'Removed from compare', description: place?.name })
        setState((current) => ({
          ...current,
          compare: current.compare.filter((item) => item !== slug),
        }))
        return
      }
      if (state.compare.length >= 3) {
        pushToast({
          tone: 'warning',
          title: 'You can compare up to 3 places',
          description: 'Remove one place from the compare tray to add another.',
        })
        return
      }
      pushToast({
        tone: 'success',
        title: 'Added to compare',
        description: place ? `${place.name} can now be compared side by side.` : undefined,
      })
      setState((current) =>
        current.compare.includes(slug) || current.compare.length >= 3
          ? current
          : { ...current, compare: [...current.compare, slug] },
      )
    },
    [state.compare, pushToast],
  )

  const addPlaceToTrip = useCallback(
    (tripId: string, slug: string) => {
      const place = getPlace(slug)
      const trip = state.trips.find((item) => item.id === tripId)
      if (!trip) return
      if (trip.placeSlugs.includes(slug)) {
        pushToast({ tone: 'info', title: 'Already in this trip', description: place?.name })
        return
      }
      pushToast({
        tone: 'success',
        title: 'Added to your trip',
        description: place ? `${place.name} was added to ${trip.name}.` : undefined,
      })
      setState((current) => ({
        ...current,
        trips: current.trips.map((item) =>
          item.id === tripId && !item.placeSlugs.includes(slug)
            ? { ...item, placeSlugs: [...item.placeSlugs, slug] }
            : item,
        ),
      }))
    },
    [state.trips, pushToast],
  )

  const removePlaceFromTrip = useCallback((tripId: string, slug: string) => {
    setState((current) => ({
      ...current,
      trips: current.trips.map((trip) =>
        trip.id === tripId
          ? { ...trip, placeSlugs: trip.placeSlugs.filter((item) => item !== slug) }
          : trip,
      ),
    }))
  }, [])

  const createTrip = useCallback(
    (name: string, when: string) => {
      const id = makeId('trip')
      setState((current) => ({
        ...current,
        trips: [
          ...current.trips,
          { id, name: name.trim(), when: when.trim(), placeSlugs: [], createdAt: Date.now() },
        ],
      }))
      pushToast({ tone: 'success', title: 'Trip created', description: `${name.trim()} is ready for places.` })
      return id
    },
    [pushToast],
  )

  const deleteTrip = useCallback(
    (tripId: string) => {
      const trip = state.trips.find((item) => item.id === tripId)
      if (!trip || !window.confirm(`Delete the trip "${trip.name}"? This cannot be undone.`)) return
      setState((current) => ({ ...current, trips: current.trips.filter((trip) => trip.id !== tripId) }))
      pushToast({ tone: 'info', title: 'Trip removed' })
    },
    [state.trips, pushToast],
  )

  const updateTrip = useCallback((tripId: string, changes: { name?: string; when?: string }) => {
    setState((current) => ({
      ...current,
      trips: current.trips.map((trip) => (trip.id === tripId ? { ...trip, ...changes } : trip)),
    }))
  }, [])

  const movePlace = useCallback((tripId: string, slug: string, step: -1 | 1) => {
    setState((current) => ({
      ...current,
      trips: current.trips.map((trip) => {
        if (trip.id !== tripId) return trip
        const from = trip.placeSlugs.indexOf(slug)
        const to = from + step
        if (from < 0 || to < 0 || to >= trip.placeSlugs.length) return trip
        const placeSlugs = [...trip.placeSlugs]
        ;[placeSlugs[from], placeSlugs[to]] = [placeSlugs[to], placeSlugs[from]]
        return { ...trip, placeSlugs }
      }),
    }))
  }, [])

  const addReport = useCallback(
    (input: Omit<ReportSubmission, 'id' | 'reference' | 'createdAt' | 'status'>) => {
      const reference = `TRV-${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase()
      const report: ReportSubmission = {
        ...input,
        id: makeId('report'),
        reference,
        createdAt: Date.now(),
        status: 'pending',
      }
      setState((current) => ({ ...current, reports: [report, ...current.reports] }))
      pushToast({
        tone: 'success',
        title: 'Report submitted',
        description: `Reference ${reference} is saved on this device.`,
      })
      return report
    },
    [pushToast],
  )

  const resetDemo = useCallback(() => {
    if (!window.confirm('Reset demo data? Saved places, trips and reports on this device will be removed.')) return
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage failures while resetting.
    }
    // A full reload is intended: it discards all in-memory demo state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/')
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      hydrated,
      toasts,
      toggleSaved,
      toggleCompare,
      removeCompare,
      clearCompare,
      addPlaceToTrip,
      removePlaceFromTrip,
      createTrip,
      deleteTrip,
      updateTrip,
      movePlace,
      addReport,
      pushToast,
      dismissToast,
      holdToast,
      releaseToast,
      resetDemo,
    }),
    [
      state,
      hydrated,
      toasts,
      toggleSaved,
      toggleCompare,
      removeCompare,
      clearCompare,
      addPlaceToTrip,
      removePlaceFromTrip,
      createTrip,
      deleteTrip,
      updateTrip,
      movePlace,
      addReport,
      pushToast,
      dismissToast,
      holdToast,
      releaseToast,
      resetDemo,
    ],
  )

  return (
    <AppContext.Provider value={value}>
      {children}
      <CompareTray />
      <Toaster />
    </AppContext.Provider>
  )
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}

function CompareTray() {
  const { compare, clearCompare, hydrated } = useApp()
  const [dismissed, setDismissed] = useState('')
  const pathname = usePathname()
  if (!hydrated || compare.length === 0 || pathname === '/compare' || dismissed === compare.join()) return null
  const places = compare.map((slug) => getPlace(slug)).filter(Boolean)

  return (
    <>
    <div aria-hidden="true" className="h-24" />
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div className="pointer-events-auto flex w-full max-w-xl items-center gap-3 rounded-2xl border border-white/10 bg-forest-deep/95 p-2.5 pl-3.5 text-ivory shadow-[0_24px_60px_-20px_rgba(20,42,28,0.7)] backdrop-blur sm:rounded-full">
        <div className="flex -space-x-2" aria-hidden="true">
          {places.slice(0, 3).map((place) => (
            <span
              key={place!.slug}
              className="size-8 overflow-hidden rounded-full border-2 border-forest-deep bg-leaf"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={place!.images[0].src} alt="" className="size-full object-cover" />
            </span>
          ))}
        </div>
        <p className="min-w-0 flex-1 text-sm font-medium">
          {compare.length} {compare.length === 1 ? 'place' : 'places'} to compare
        </p>
        <button
          type="button"
          onClick={clearCompare}
          className="hidden rounded-full px-2 py-1 text-xs font-medium text-ivory/70 transition hover:bg-white/10 hover:text-ivory sm:inline-flex"
        >
          Clear
        </button>
        <Link
          href="/compare"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gold px-4 text-sm font-semibold text-forest-night transition hover:bg-gold-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          Compare
        </Link>
        <button
          type="button"
          onClick={() => setDismissed(compare.join())}
          aria-label="Hide compare bar"
          className="grid size-7 place-items-center rounded-full text-ivory/70 transition hover:bg-white/10 hover:text-ivory"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
    </>
  )
}

function Toaster() {
  const { toasts, dismissToast, holdToast, releaseToast } = useApp()
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed right-4 bottom-24 z-[80] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 sm:bottom-6"
    >
      {toasts.map((toast) => {
        const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'warning' ? TriangleAlert : Info
        return (
          <div
            key={toast.id}
            onMouseEnter={() => holdToast(toast.id)}
            onMouseLeave={() => releaseToast(toast.id)}
            onFocus={() => holdToast(toast.id)}
            onBlur={() => releaseToast(toast.id)}
            className={cn(
              'animate-rise pointer-events-auto flex items-start gap-3 rounded-2xl border bg-card p-3.5 pr-2.5 text-foreground shadow-[0_24px_50px_-24px_rgba(20,42,28,0.55)]',
              toast.tone === 'warning' ? 'border-[#ecc3af]' : 'border-border',
            )}
          >
            <span
              className={cn(
                'mt-0.5 grid size-7 shrink-0 place-items-center rounded-full',
                toast.tone === 'success' && 'bg-leaf text-forest',
                toast.tone === 'warning' && 'bg-[#fbe9df] text-[#95401f]',
                toast.tone === 'info' && 'bg-sand text-gold-deep',
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
