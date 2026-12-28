'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, LocateFixed, MapPin, Search } from 'lucide-react'
import { useApp } from '@/components/app-provider'
import { useRegion } from '@/components/region-provider'
import { cn } from '@/lib/utils'
import type { RegionId } from '@/lib/types'

export interface SearchSubmitValue {
  query: string
  near?: { lat: number; lng: number }
}

export function SearchBar({
  initialQuery = '',
  onSubmit,
  className,
  id = 'site-search',
}: {
  initialQuery?: string
  onSubmit?: (value: SearchSubmitValue) => void
  className?: string
  id?: string
}) {
  const router = useRouter()
  const { pushToast } = useApp()
  const { activeDestinationState, setActiveDestinationState } = useRegion()
  const [query, setQuery] = useState(initialQuery)
  const [locating, setLocating] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = query.trim()
    if (onSubmit) {
      onSubmit({ query: value })
      return
    }
    const params = new URLSearchParams()
    if (value) params.set('q', value)
    params.set('region', activeDestinationState)
    router.push(`/accessible-travel?${params.toString()}`)
  }

  function useMyLocation() {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      pushToast({
        tone: 'warning',
        title: 'Location is not available in this browser',
        description: 'Kerala is selected as the destination, so you can keep searching.',
      })
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        const near = { lat: position.coords.latitude, lng: position.coords.longitude }
        const value = query.trim()
        if (onSubmit) {
          onSubmit({ query: value, near })
        } else {
          const params = new URLSearchParams()
          if (value) params.set('q', value)
          params.set('near', `${near.lat.toFixed(4)},${near.lng.toFixed(4)}`)
          router.push(`/accessible-travel?${params.toString()}`)
        }
      },
      () => {
        setLocating(false)
        pushToast({
          tone: 'warning',
          title: 'Location permission was not granted',
          description: 'No problem — searches are scoped to Kerala by default.',
        })
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    )
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        'flex flex-col gap-2 rounded-[1.6rem] border border-border/80 bg-card p-2 shadow-[0_30px_70px_-32px_rgba(20,42,28,0.6)] md:flex-row md:items-center md:rounded-full md:p-1.5',
        className,
      )}
    >
      <div className="flex flex-1 items-center gap-3 rounded-full px-3 focus-within:ring-3 focus-within:ring-forest/60 md:pl-5">
        <Search className="size-[18px] shrink-0 text-forest" aria-hidden="true" />
        <label htmlFor={id} className="sr-only">
          Search places, hotels, restaurants or attractions
        </label>
        <input
          id={id}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search places, hotels, restaurants or attractions..."
          className="h-11 w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-muted-foreground/90"
          autoComplete="off"
        />
      </div>

      <div className="flex items-center gap-1 border-t border-border/70 px-1.5 pt-2 pb-1 md:border-t-0 md:border-l md:border-border/80 md:py-0 md:pr-1 md:pl-2">
        <div className="relative flex items-center gap-1.5 pl-2">
          <MapPin className="size-[18px] shrink-0 text-gold-deep" aria-hidden="true" />
          <label htmlFor={`${id}-region`} className="sr-only">
            Destination state
          </label>
          <select
            id={`${id}-region`}
            value={activeDestinationState}
            onChange={(e) => setActiveDestinationState(e.target.value as RegionId)}
            className="bg-transparent pr-1 text-sm font-semibold text-ink outline-none"
          >
            <option value="kerala">Kerala</option>
            <option value="uttar-pradesh">Uttar Pradesh</option>
          </select>
        </div>
        <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          aria-label="Use my location to sort places by distance"
          className="inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-ink/85 transition hover:bg-leaf hover:text-forest-deep disabled:opacity-60"
        >
          <LocateFixed className={cn('size-4 text-forest', locating && 'animate-pulse')} aria-hidden="true" />
          <span className="hidden sm:inline">{locating ? 'Locating…' : 'Use my location'}</span>
        </button>
      </div>

      <button
        type="submit"
        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-ivory transition hover:bg-forest-deep focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px md:h-12 md:px-7"
      >
        Search
        <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </form>
  )
}
