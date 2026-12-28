'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Heart, MapPin } from 'lucide-react'
import { useApp } from '@/components/app-provider'
import { useRegion } from '@/components/region-provider'
import { StatusBadge } from '@/components/status-badge'
import { CATEGORY_LABEL, formatUpdated } from '@/lib/accessibility'
import type { Place } from '@/lib/types'
import { cn } from '@/lib/utils'

export function PlaceCard({
  place,
  className,
  distanceKm,
}: {
  place: Place
  className?: string
  distanceKm?: number
}) {
  const { saved, toggleSaved, compare, toggleCompare, hydrated } = useApp()
  const { effectiveThemeRegion } = useRegion()
  const isUpStyle =
    place.regionId === 'uttar-pradesh' ||
    (!place.regionId && effectiveThemeRegion === 'uttar-pradesh')
  const inCompare = hydrated && compare.includes(place.slug)
  const isSaved = hydrated && saved.includes(place.slug)

  return (
    <article
      className={cn(
        'group flex h-full flex-col overflow-hidden bg-card transition-all duration-300 hover:-translate-y-1',
        isUpStyle
          ? 'rounded-t-[1.75rem] rounded-b-xl border-2 border-[#C49A52]/55 shadow-[0_22px_50px_-38px_rgba(124,48,53,0.45)] hover:border-[#B65D43]'
          : 'rounded-3xl border border-border/80 shadow-[0_22px_50px_-38px_rgba(20,42,28,0.6)] hover:border-forest/25 hover:shadow-[0_30px_55px_-32px_rgba(20,42,28,0.45)]',
        className,
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-leaf">
        <Image
          src={place.images[0].src}
          alt={place.images[0].alt}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 380px"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-forest-night/55 via-transparent to-transparent"
        />
        <span className="absolute bottom-3 left-3 rounded-full bg-forest-night/65 px-2.5 py-1 text-xs font-semibold tracking-wide text-ivory backdrop-blur-sm">
          {CATEGORY_LABEL[place.category]}
        </span>
        <button
          type="button"
          onClick={() => toggleSaved(place.slug)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${place.name} from saved places` : `Save ${place.name}`}
          className="absolute top-3 right-3 grid size-9 place-items-center rounded-full border border-white/60 bg-card/90 text-forest shadow-sm backdrop-blur transition hover:scale-105 hover:bg-card"
        >
          <Heart
            className={cn('size-[18px] transition', isSaved && 'fill-[#b0432c] text-[#b0432c]')}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[1.35rem] leading-snug font-semibold text-ink">
          <Link
            href={`/places/${place.slug}`}
            className="rounded-sm decoration-gold decoration-2 underline-offset-4 transition-colors hover:text-forest-deep hover:underline"
          >
            {place.name}
          </Link>
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0 text-gold-deep" aria-hidden="true" />
          {place.area}
          {distanceKm !== undefined && <span>· about {Math.round(distanceKm)} km away</span>}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <StatusBadge status={place.status} size="sm" />
          <span className="text-xs leading-tight text-muted-foreground">
            Updated {formatUpdated(place.updated)} · demo record
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink/85">{place.tagline}</p>

        <Link
          href={`/places/${place.slug}`}
          className="mt-3.5 inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-semibold text-forest transition-colors hover:text-forest-deep"
        >
          View accessibility details
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>

        <label className="mt-3 inline-flex w-fit cursor-pointer items-center gap-2 text-sm text-forest-deep">
          <input type="checkbox" className="size-4 accent-[#2f6b47]" checked={inCompare} onChange={() => toggleCompare(place.slug)} />
          Compare<span className="sr-only"> {place.name}</span>
        </label>

        <div className="mt-auto flex gap-2 pt-5">
          <button
            type="button"
            onClick={() => toggleSaved(place.slug)}
            aria-pressed={isSaved}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-3 text-sm font-semibold whitespace-nowrap text-forest-deep transition hover:border-forest/40 hover:bg-leaf"
          >
            <Heart
              className={cn('size-4', isSaved && 'fill-[#b0432c] text-[#b0432c]')}
              aria-hidden="true"
            />
            {isSaved ? 'Saved' : 'Save'}
          </button>
          <Link
            href={`/places/${place.slug}`}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-forest px-3 text-sm font-semibold whitespace-nowrap text-ivory transition hover:bg-forest-deep"
          >
            View Details
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
