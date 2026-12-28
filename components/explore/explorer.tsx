'use client'

import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useRef, useState } from 'react'
import {
  ChevronDown,
  Info,
  List,
  LocateFixed,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import type { ChatMessage } from '@/lib/types'
import { AssistantChat, type AssistantSeed } from '@/components/assistant/assistant-chat'
import { CategoryCards } from '@/components/category-cards'
import { FilterPanel } from '@/components/explore/filter-panel'
import { PlaceCard } from '@/components/place-card'
import { useRegion } from '@/components/region-provider'
import { SearchBar, type SearchSubmitValue } from '@/components/search-bar'
import { STATUS_DOT } from '@/components/status-badge'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
  CATEGORIES,
  CATEGORY_LABEL,
  filterPlaces,
  FILTER_LABEL_BY_KEY,
  FILTER_GROUPS,
  formatUpdated,
  SORT_OPTIONS,
  STATUS_META,
} from '@/lib/accessibility'
import { ALL_PLACES } from '@/lib/data/places'
import type { AccessibilityStatus, CategoryId, Place, RegionId, SortId } from '@/lib/types'
import { cn } from '@/lib/utils'

const MapView = dynamic(() => import('./map-view'), {
  ssr: false,
  loading: () => (
    <div className="h-[600px] w-full animate-pulse rounded-3xl border border-border/80 bg-leaf" />
  ),
})

const ALL_FILTER_KEYS = new Set(FILTER_GROUPS.flatMap((group) => group.options.map((option) => option.key)))

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (value: number) => (value * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

function parseNear(value: string | null): { lat: number; lng: number } | null {
  if (!value) return null
  const [lat, lng] = value.split(',').map(Number)
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null
}

function findPlaces(
  query: string,
  category: CategoryId | 'all',
  filterKey: string,
  sort: SortId,
  nearParam: string | null,
  region: RegionId | 'all',
) {
  const regionPool =
    region === 'all'
      ? ALL_PLACES
      : ALL_PLACES.filter((p) => (p.regionId ?? 'kerala') === region)
  const base = filterPlaces(regionPool, {
    query,
    category,
    filters: filterKey ? filterKey.split(',') : [],
    sort,
  })
  const near = parseNear(nearParam)
  if (!near || sort !== 'relevant') return base
  return [...base].sort((a, b) => distanceKm(near, a.coords) - distanceKm(near, b.coords))
}

export function Explorer() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { activeDestinationState, setActiveDestinationState } = useRegion()

  // Search state lives in the address, so Back and header links behave.
  const rawRegion = searchParams.get('region')
  const region: RegionId | 'all' =
    rawRegion === 'kerala' || rawRegion === 'uttar-pradesh' || rawRegion === 'all'
      ? rawRegion
      : activeDestinationState
  const query = searchParams.get('q') ?? ''
  const rawCategory = searchParams.get('category')
  const category: CategoryId | 'all' = CATEGORIES.some((item) => item.id === rawCategory)
    ? (rawCategory as CategoryId)
    : 'all'
  const filters = (searchParams.get('filters') ?? '').split(',').filter((key) => ALL_FILTER_KEYS.has(key))
  const rawSort = searchParams.get('sort')
  const sort: SortId = SORT_OPTIONS.some((option) => option.id === rawSort) ? (rawSort as SortId) : 'relevant'
  const view: 'list' | 'map' = searchParams.get('view') === 'map' ? 'map' : 'list'
  const nearParam = searchParams.get('near')
  const chatStore = useState<ChatMessage[]>([])
  const [aiOpen, setAiOpen] = useState(true)
  const [aiSeed, setAiSeed] = useState<AssistantSeed | undefined>(undefined)
  const [filtersSheetOpen, setFiltersSheetOpen] = useState(false)
  const [aiSheetOpen, setAiSheetOpen] = useState(false)

  const resultsRef = useRef<HTMLDivElement | null>(null)

  function setParams(changes: Record<string, string | null>) {
    const params = new URLSearchParams(window.location.search)
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    const qs = params.toString()
    window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname)
  }

  const setSort = (next: SortId) => setParams({ sort: next === 'relevant' ? null : next })
  const setView = (next: 'list' | 'map') => setParams({ view: next === 'map' ? 'map' : null })

  function scrollToResults() {
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  function handleSearch(value: SearchSubmitValue) {
    setParams({
      q: value.query || null,
      ...(value.near
        ? { near: `${value.near.lat.toFixed(4)},${value.near.lng.toFixed(4)}`, sort: null, view: null }
        : {}),
    })
    scrollToResults()
  }

  function handleCategory(nextId: CategoryId) {
    setParams({ category: category === nextId ? null : nextId, view: null })
    scrollToResults()
  }

  function toggleFilter(key: string) {
    const next = filters.includes(key) ? filters.filter((item) => item !== key) : [...filters, key]
    setParams({ filters: next.join(',') || null })
  }

  function clearFilters() {
    setParams({ filters: null })
  }

  function resetEverything() {
    setParams({ q: null, category: null, filters: null, near: null, sort: null })
  }

  function applyFilters() {
    setFiltersSheetOpen(false)
    scrollToResults()
  }

  function askAssistant(prompt: string) {
    setAiSeed({ prompt, nonce: Date.now() })
    const isWide = typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches
    if (isWide) setAiOpen(true)
    else setAiSheetOpen(true)
  }

  const filterKey = filters.join()
  const results = findPlaces(query, category, filterKey, sort, nearParam, region)

  const regionTotal =
    region === 'all'
      ? ALL_PLACES.length
      : ALL_PLACES.filter((p) => (p.regionId ?? 'kerala') === region).length
  const near = parseNear(nearParam)
  const outsideKerala = near !== null && Math.min(...ALL_PLACES.map((place) => distanceKm(near, place.coords))) > 200

  const activeFilterLabels = filters
    .filter((key) => ALL_FILTER_KEYS.has(key))
    .map((key) => ({ key, label: FILTER_LABEL_BY_KEY[key] ?? key }))

  const statusCounts = (() => {
    const counts = new Map<AccessibilityStatus, number>()
    for (const place of results) counts.set(place.status, (counts.get(place.status) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  })()

  const categoryLabel = category === 'all' ? null : CATEGORIES.find((item) => item.id === category)?.label
  const countText = query.trim()
    ? `${results.length} of ${regionTotal} sample places match “${query.trim()}”`
    : `${results.length} ${results.length === 1 ? 'place' : 'places'} shown`

  const isUPHero = region === 'uttar-pradesh'

  return (
    <>
      <section className="relative isolate overflow-hidden bg-forest-night">
        <Image
          src={isUPHero ? '/images/uttar-pradesh/taj-mahal-agra.jpg' : '/images/kerala/alappuzha-houseboat.jpg'}
          alt={
            isUPHero
              ? 'Taj Mahal reflected in the Charbagh pool in Agra, Uttar Pradesh'
              : 'A traditional thatched houseboat gliding through the Alappuzha backwaters, lined with coconut palms'
          }
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-[center_58%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-night/95 via-forest-deep/80 to-forest-night/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-night/90 via-forest-night/5 to-forest-night/35"
        />

        <div className="container-page relative pt-14 pb-32 sm:pt-16 lg:pt-20 lg:pb-36">
          <div className="max-w-3xl text-ivory">
            <p className="eyebrow animate-rise text-gold-soft">
              <span className="h-px w-8 bg-gold" aria-hidden="true" />
              Accessibility for Travellers ·{' '}
              {region === 'uttar-pradesh'
                ? 'Uttar Pradesh'
                : region === 'kerala'
                  ? 'Kerala'
                  : 'Kerala & Uttar Pradesh'}
            </p>
            <h1
              className="animate-rise mt-5 font-display text-[2.65rem] leading-[1.04] font-semibold tracking-[-0.02em] text-balance sm:text-6xl lg:text-[4.1rem]"
              style={{ animationDelay: '80ms' }}
            >
              Travel comfortably,
              <br />
              Explore <span className="text-gold italic">confidently.</span>
            </h1>
            <p
              className="animate-rise mt-5 max-w-xl text-base leading-relaxed text-ivory/85 sm:text-lg"
              style={{ animationDelay: '160ms' }}
            >
              Discover places, stays and experiences with accessibility information that helps you
              plan with confidence.
            </p>
            <div
              className="animate-rise mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ivory/75"
              style={{ animationDelay: '240ms' }}
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-forest-night/40 px-3 py-1.5 font-medium text-gold-soft backdrop-blur-sm">
                <Info className="size-3.5" aria-hidden="true" />
                Demonstration data · sample records only
              </span>
              <span>
                {regionTotal} places in{' '}
                {region === 'uttar-pradesh'
                  ? 'Uttar Pradesh'
                  : region === 'kerala'
                    ? 'Kerala'
                    : 'both states'}
              </span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {(
                [
                  ['kerala', 'Kerala'],
                  ['uttar-pradesh', 'Uttar Pradesh'],
                  ['all', 'All states'],
                ] as const
              ).map(([rId, label]) => (
                <button
                  key={rId}
                  type="button"
                  onClick={() => {
                    setParams({ region: rId })
                    if (rId !== 'all') setActiveDestinationState(rId)
                  }}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                    region === rId
                      ? 'bg-gold text-forest-night'
                      : 'border border-white/25 bg-white/10 text-ivory hover:bg-white/20',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="container-page relative z-10 -mt-20">
        <SearchBar key={query} initialQuery={query} onSubmit={handleSearch} className="mx-auto max-w-5xl" />
      </div>

      <section className="container-page pt-10" aria-label="Browse by category">
        <CategoryCards selected={category} onSelect={handleCategory} />
      </section>

      <section
        id="places"
        aria-label="Accessible places"
        className="mt-10 scroll-mt-20 border-t border-border/60 bg-leaf/35 pt-8 pb-20"
      >
        <div className="container-page">
          <div className="flex flex-col gap-3 rounded-2xl border border-gold/35 bg-gold-soft/45 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink/85">
              <Info className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-gold-deep">Demonstration data.</strong> Every
                accessibility detail below is a sample record made for this prototype — not a
                verified real-world claim. Check with the venue before you travel.
              </span>
            </p>
            <Link
              href="/#status-guide"
              className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-gold-deep underline decoration-gold/60 underline-offset-4 transition hover:text-forest"
            >
              What each label means
            </Link>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[268px_minmax(0,1fr)] xl:grid-cols-[268px_minmax(0,1fr)_340px]">
            <aside className="hidden lg:block" aria-label="Accessibility filters">
              <div className="sticky top-24 h-[calc(100vh-7.5rem)] max-h-[860px]">
                <FilterPanel
                  idPrefix="desktop-filters"
                  className="h-full"
                  filters={filters}
                  onToggle={toggleFilter}
                  onClear={clearFilters}
                  onApply={applyFilters}
                  places={ALL_PLACES}
                  category={category}
                  resultCount={results.length}
                />
              </div>
            </aside>

          <div ref={resultsRef} className="min-w-0 scroll-mt-24">
              <h2 className="sr-only">Results</h2>
              <div className="mb-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFiltersSheetOpen(true)}
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-forest-deep shadow-sm transition hover:border-forest/30 hover:bg-leaf lg:hidden"
                    >
                      <SlidersHorizontal className="size-4" aria-hidden="true" />
                      Filters
                      {filters.length > 0 && (
                        <span className="grid size-5 place-items-center rounded-full bg-forest text-xs font-bold text-ivory">
                          {filters.length}
                        </span>
                      )}
                    </button>

                    <div
                      role="group"
                      aria-label="Switch between list and map view"
                      className="inline-flex rounded-full border border-border bg-card p-1 shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => setView('list')}
                        aria-pressed={view === 'list'}
                        className={cn(
                          'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition',
                          view === 'list'
                            ? 'bg-forest text-ivory'
                            : 'text-ink/75 hover:bg-leaf hover:text-forest-deep',
                        )}
                      >
                        <List className="size-4" aria-hidden="true" />
                        List View
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('map')}
                        aria-pressed={view === 'map'}
                        className={cn(
                          'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition',
                          view === 'map'
                            ? 'bg-forest text-ivory'
                            : 'text-ink/75 hover:bg-leaf hover:text-forest-deep',
                        )}
                      >
                        <MapIcon className="size-4" aria-hidden="true" />
                        Map View
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => askAssistant('Suggest alternatives when information is missing.')}
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-forest/30 bg-card px-4 text-sm font-semibold text-forest-deep shadow-sm transition hover:bg-leaf xl:hidden"
                    >
                      <Sparkles className="size-4 text-gold-deep" aria-hidden="true" />
                      Ask AI
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor="sort-places" className="sr-only text-sm text-muted-foreground sm:not-sr-only">
                      Sort by:
                    </label>
                    <div className="relative">
                      <select
                        id="sort-places"
                        value={sort}
                        onChange={(event) => setSort(event.target.value as SortId)}
                        className="h-10 appearance-none rounded-full border border-border bg-card pr-9 pl-4 text-sm font-medium text-ink shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                      >
                        {SORT_OPTIONS.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <p role="status" className="text-sm font-medium text-ink/80">
                    {countText}
                  </p>

                  {categoryLabel && (
                    <button
                      type="button"
                      onClick={() => handleCategory(category as CategoryId)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-forest/25 bg-leaf px-3 py-1 text-xs font-semibold text-forest-deep transition hover:bg-leaf/70"
                    >
                      {categoryLabel}
                      <X className="size-3.5" aria-hidden="true" />
                      <span className="sr-only">Remove category filter</span>
                    </button>
                  )}
                  {activeFilterLabels.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleFilter(item.key)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-ink/85 transition hover:border-forest/30 hover:bg-leaf"
                    >
                      {item.label}
                      <X className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      <span className="sr-only">Remove filter</span>
                    </button>
                  ))}
                  {outsideKerala && (
                    <p className="w-full text-sm text-gold-deep" role="status">You seem to be outside Kerala, so distances are long.</p>
                  )}
                  {near && (
                    <button
                      type="button"
                      onClick={() => setParams({ near: null })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft/60 px-3 py-1 text-xs font-semibold text-gold-deep transition hover:bg-gold-soft"
                    >
                      <LocateFixed className="size-3.5" aria-hidden="true" />
                      Nearest to you
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  )}

                  {(filters.length > 0 || category !== 'all' || query.trim() || near) && (
                    <button
                      type="button"
                      onClick={resetEverything}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-forest transition hover:bg-leaf"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>

              {results.length === 0 ? (
                <div className="card-surface flex flex-col items-center gap-3 px-6 py-14 text-center">
                  <span className="grid size-14 place-items-center rounded-full bg-leaf text-forest">
                    <Search className="size-6" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-2xl font-semibold text-forest-deep">
                    No places match this combination yet
                  </h2>
                  <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                    Try removing a filter, switching category, or clearing the search. If a detail
                    has not been recorded, it will not appear in filtered results.
                  </p>
                  <div className="mt-2 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={resetEverything}
                      className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-background px-5 text-sm font-semibold text-forest-deep transition hover:bg-leaf"
                    >
                      Clear search and filters
                    </button>
                    <button
                      type="button"
                      onClick={() => askAssistant('Suggest alternatives when information is missing.')}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
                    >
                      <Sparkles className="size-4" aria-hidden="true" />
                      Ask the assistant
                    </button>
                  </div>
                </div>
              ) : view === 'list' ? (
                <div className="places-grid">
                  {results.map((place: Place) => (
                    <PlaceCard key={place.slug} place={place} distanceKm={near ? distanceKm(near, place.coords) : undefined} />
                  ))}
                </div>
              ) : (
                <div className="relative">
                  <MapView places={results} className="h-[600px] w-full" />
                  <div className="mt-2 rounded-2xl border border-border/80 bg-card/95 px-3.5 py-3 shadow-lg backdrop-blur sm:pointer-events-none sm:absolute sm:bottom-4 sm:left-4 sm:z-10 sm:mt-0">
                    <p className="mb-1.5 text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
                      Sample records
                    </p>
                    <ul className="space-y-1">
                      {statusCounts.map(([status, count]) => (
                        <li key={status} className="flex items-center gap-2 text-xs text-ink/85">
                          <span className={cn('size-2 rounded-full', STATUS_DOT[status])} aria-hidden="true" />
                          {STATUS_META[status].label}
                          <span className="ml-auto pl-3 font-semibold tabular-nums">{count}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {view === 'map' && results.length > 0 && (
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  Pins mark approximate locations of sample records. Open a pin to see its status
                  and a link to the full accessibility record. Map tiles © OpenStreetMap
                  contributors.
                </p>
              )}

              {results.length > 0 && (
                <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
                  {ALL_PLACES.length} demonstration records across {CATEGORIES.length} categories · Latest
                  sample update {formatUpdated(
                    [...ALL_PLACES].sort((a, b) => b.updated.localeCompare(a.updated))[0].updated,
                  )}{' '}
                  · {category === 'all' ? 'All categories' : CATEGORY_LABEL[category]}
                </p>
              )}
            </div>

            <aside className="hidden xl:block" aria-label="Accessibility assistant">
              <div className="sticky top-24">
                {aiOpen ? (
                  <div className="flex h-[calc(100vh-8rem)] max-h-[820px] min-h-[560px] flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-[0_30px_70px_-40px_rgba(20,42,28,0.55)]">
                    <header className="relative overflow-hidden bg-gradient-to-br from-forest via-forest to-forest-deep px-4 py-4 text-ivory">
                      <div className="flex items-start gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold text-forest-night">
                          <Sparkles className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-display text-[1.08rem] leading-snug font-semibold text-balance">
                            Find places that match your accessibility needs.
                          </h2>
                          <p className="mt-1 text-xs text-ivory/70">
                            Demo assistant · mock answers from sample records
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAiOpen(false)}
                          aria-label="Close assistant panel"
                          className="-mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-full text-ivory/80 transition hover:bg-white/10 hover:text-ivory"
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    </header>
                    <AssistantChat
                      variant="panel"
                      store={chatStore}
                      seed={aiSeed}
                      onResetAvailable
                      className="min-h-0 flex-1"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAiOpen(true)}
                    className="w-full rounded-3xl border border-forest/25 bg-gradient-to-br from-forest to-forest-deep p-5 text-left text-ivory shadow-[0_24px_60px_-40px_rgba(20,42,28,0.7)] transition hover:border-gold/50"
                  >
                    <span className="grid size-10 place-items-center rounded-full bg-gold text-forest-night">
                      <Sparkles className="size-5" aria-hidden="true" />
                    </span>
                    <span className="mt-3 block font-display text-lg font-semibold">
                      Open the accessibility assistant
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-ivory/75">
                      Compare places, find step-free options and see what information is missing.
                    </span>
                  </button>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <Sheet open={filtersSheetOpen} onOpenChange={setFiltersSheetOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[92vw] max-w-sm gap-0 bg-ivory p-3"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Accessibility filters</SheetTitle>
            <SheetDescription>
              Filter sample places by mobility, vision, hearing, sensory and general accessibility
              details.
            </SheetDescription>
          </SheetHeader>
          <div className="flex items-center justify-between px-1 pt-1 pb-2">
            <p className="text-sm font-semibold text-forest-deep">Refine results</p>
            <button
              type="button"
              onClick={() => setFiltersSheetOpen(false)}
              aria-label="Close filters"
              className="grid size-9 place-items-center rounded-full border border-border bg-card text-ink transition hover:bg-leaf"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <FilterPanel
            idPrefix="mobile-filters"
            className="min-h-0 flex-1"
            filters={filters}
            onToggle={toggleFilter}
            onClear={clearFilters}
            onApply={applyFilters}
            places={ALL_PLACES}
            category={category}
            resultCount={results.length}
          />
        </SheetContent>
      </Sheet>

      <Sheet open={aiSheetOpen} onOpenChange={setAiSheetOpen}>
        <SheetContent side="right" showCloseButton={false} className="w-full gap-0 bg-card p-0 sm:max-w-md">
          <SheetHeader className="sr-only">
            <SheetTitle>Accessibility assistant</SheetTitle>
            <SheetDescription>
              Ask the demo assistant about step-free access, lifts, toilets, quiet spaces and other
              accessibility details.
            </SheetDescription>
          </SheetHeader>
          <header className="flex items-start gap-3 bg-gradient-to-br from-forest via-forest to-forest-deep px-4 py-4 text-ivory">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold text-forest-night">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-snug font-semibold">
                Find places that match your accessibility needs.
              </p>
              <p className="mt-1 text-xs text-ivory/70">
                Demo assistant · mock answers from sample records
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAiSheetOpen(false)}
              aria-label="Close assistant"
              className="grid size-8 shrink-0 place-items-center rounded-full text-ivory/80 transition hover:bg-white/10 hover:text-ivory"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>
          <AssistantChat variant="panel" store={chatStore} seed={aiSeed} onResetAvailable className="min-h-0 flex-1" />
        </SheetContent>
      </Sheet>
    </>
  )
}
