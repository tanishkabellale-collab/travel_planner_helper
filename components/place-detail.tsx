'use client'

import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import {
  Accessibility,
  ArrowLeft,
  ArrowUpRight,
  Brain,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  Ear,
  Eye,
  FileText,
  Heart,
  Info,
  Layers,
  MapPin,
  Route,
  Sparkles,
} from 'lucide-react'
import { useApp } from '@/components/app-provider'
import { PlaceCrowd } from '@/components/place-crowd'
import { PlaceReviews } from '@/components/place-reviews'
import { PlaceTransport } from '@/components/place-transport'
import { StatusBadge } from '@/components/status-badge'
import {
  ATTRIBUTE_GROUP,
  CATEGORY_LABEL,
  DEMO_NOTICE,
  formatUpdated,
  formatUpdatedLong,
  GROUP_BLURB,
  GROUP_LABEL,
  AVAILABILITY_LABEL,
  countPositive,
  sourcesFor,
  STATUS_META,
  reportTypeLabel,
} from '@/lib/accessibility'
import type { AccessibilityGroupId, Place } from '@/lib/types'
import { cn } from '@/lib/utils'

const DetailMap = dynamic(() => import('@/components/explore/map-view'), {
  ssr: false,
  loading: () => (
    <div className="h-[220px] w-full animate-pulse rounded-3xl border border-border/80 bg-leaf" />
  ),
})

const GROUP_ICON: Record<Exclude<AccessibilityGroupId, 'general'>, typeof Accessibility> = {
  mobility: Accessibility,
  vision: Eye,
  hearing: Ear,
  sensory: Brain,
}

const DETAIL_GROUPS: Exclude<AccessibilityGroupId, 'general'>[] = [
  'mobility',
  'vision',
  'hearing',
  'sensory',
]

export function PlaceDetail({ place }: { place: Place }) {
  const router = useRouter()
  const {
    saved,
    compare,
    trips,
    hydrated,
    toggleSaved,
    toggleCompare,
    addPlaceToTrip,
    pushToast,
  } = useApp()
  const [imageIndex, setImageIndex] = useState(0)
  const [selectedTripId, setSelectedTripId] = useState<string>(trips[0]?.id ?? '')
  const singlePlace = useMemo(() => [place], [place])

  const isSaved = hydrated && saved.includes(place.slug)
  const inCompare = hydrated && compare.includes(place.slug)
  const activeImage = place.images[imageIndex] ?? place.images[0]
  const sources = sourcesFor(place)
  const selectedTrip = trips.find((trip) => trip.id === selectedTripId) ?? trips[0]
  const alreadyInTrip = Boolean(selectedTrip?.placeSlugs.includes(place.slug))

  function showImage(index: number) {
    const total = place.images.length
    setImageIndex((index + total) % total)
  }

  function askAiAboutPlace() {
    router.push(
      `/assistant?place=${place.slug}&q=${encodeURIComponent(`What accessibility information is recorded for ${place.name}?`)}`,
    )
  }

  function addToSelectedTrip() {
    if (!selectedTrip) {
      pushToast({
        tone: 'info',
        title: 'Create a trip first',
        description: 'Open My Trips to create a trip, then add places to it.',
      })
      return
    }
    addPlaceToTrip(selectedTrip.id, place.slug)
  }

  return (
    <div className="pb-20">
      <section className="border-b border-border/60 bg-leaf/35">
        <div className="container-page py-6 sm:py-8">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link
                  href="/accessible-travel"
                  className="inline-flex items-center gap-1 rounded-md transition hover:text-forest"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  Accessible Travel
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>Kerala</li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-ink">
                {place.name}
              </li>
            </ol>
          </nav>

          <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-forest px-3 py-1 text-xs font-semibold tracking-wide text-ivory">
                  {CATEGORY_LABEL[place.category]}
                </span>
                <StatusBadge status={place.status} />
                <span className="demo-chip">Demonstration record</span>
              </div>
              <h1 className="mt-3 font-display text-[2.4rem] leading-[1.06] font-semibold tracking-[-0.015em] text-forest-deep text-balance sm:text-5xl">
                {place.name}
              </h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 text-gold-deep" aria-hidden="true" />
                  {place.area} · {place.district}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-4 text-gold-deep" aria-hidden="true" />
                  Updated {formatUpdatedLong(place.updated)}
                </span>
              </p>
              <p className="mt-4 text-[15px] leading-relaxed text-ink/85">{place.tagline}</p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleSaved(place.slug)}
                aria-pressed={isSaved}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition',
                  isSaved
                    ? 'border-[#e7b7ab] bg-[#fbe9df] text-[#95401f]'
                    : 'border-border bg-card text-forest-deep hover:border-forest/40 hover:bg-leaf',
                )}
              >
                <Heart className={cn('size-4', isSaved && 'fill-current')} aria-hidden="true" />
                {isSaved ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(place.slug)}
                aria-pressed={inCompare}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition',
                  inCompare
                    ? 'border-forest bg-forest text-ivory'
                    : 'border-border bg-card text-forest-deep hover:border-forest/40 hover:bg-leaf',
                )}
              >
                <Layers className="size-4" aria-hidden="true" />
                {inCompare ? 'In compare' : 'Compare'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page grid grid-cols-[minmax(0,1fr)] gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-10">
        <div className="min-w-0 space-y-8">
          <PendingReports slug={place.slug} />
          <figure>
            <div className="relative aspect-[16/9] overflow-hidden rounded-[1.75rem] border border-border/70 bg-leaf shadow-[0_26px_60px_-40px_rgba(20,42,28,0.6)]">
              <Image
                key={activeImage.src}
                src={activeImage.src}
                alt={activeImage.alt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 900px"
                className="animate-fade-in object-cover"
              />
              {place.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => showImage(imageIndex - 1)}
                    aria-label="Show previous photo"
                    className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/50 bg-card/90 text-forest shadow-sm backdrop-blur transition hover:bg-card"
                  >
                    <ChevronLeft className="size-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => showImage(imageIndex + 1)}
                    aria-label="Show next photo"
                    className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/50 bg-card/90 text-forest shadow-sm backdrop-blur transition hover:bg-card"
                  >
                    <ChevronRight className="size-5" aria-hidden="true" />
                  </button>
                  <span className="absolute right-3 bottom-3 rounded-full bg-forest-night/70 px-2.5 py-1 text-xs font-semibold text-ivory backdrop-blur">
                    Photo {imageIndex + 1} of {place.images.length}
                  </span>
                </>
              )}
            </div>
            <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Illustrative image, not a verified photo of this venue</span>
            </figcaption>

            {place.images.length > 1 && (
              <div className="mt-3 flex gap-2.5" role="group" aria-label="Photo gallery">
                {place.images.map((image, index) => (
                  <button
                    key={image.src}
                    type="button"
                    onClick={() => setImageIndex(index)}
                    aria-label={`Show photo ${index + 1}: ${image.alt}`}
                    aria-current={index === imageIndex ? 'true' : undefined}
                    className={cn(
                      'relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition',
                      index === imageIndex
                        ? 'border-forest ring-2 ring-forest/20'
                        : 'border-transparent opacity-70 hover:opacity-100',
                    )}
                  >
                    <Image src={image.src} alt="" fill sizes="96px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </figure>

          <section className="card-surface p-6 sm:p-7" aria-labelledby="overview-heading">
            <p className="eyebrow text-gold-deep">Overview</p>
            <h2 id="overview-heading" className="mt-2 font-display text-2xl font-semibold text-forest-deep sm:text-3xl">
              About {place.name}
            </h2>
            <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink/85">
              {place.overview.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf px-3 py-1.5 font-medium text-forest-deep">
                <Info className="size-3.5" aria-hidden="true" />
                {place.entryNote}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1.5 font-medium text-gold-deep">
                <MapPin className="size-3.5" aria-hidden="true" />
                {place.area}
              </span>
            </div>
          </section>

          <section aria-labelledby="accessibility-heading">
            <div className="mb-4">
              <p className="eyebrow text-gold-deep">Accessibility details</p>
              <h2 id="accessibility-heading" className="mt-2 font-display text-2xl font-semibold text-forest-deep sm:text-3xl">
                Mobility, vision, hearing and sensory access
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                Every detail below shows its own status, evidence note, source and date. Details
                marked Unknown or Not Verified are shown on purpose — they are gaps in the record.
              </p>
            </div>

            <div className="space-y-4">
              {DETAIL_GROUPS.map((group) => {
                const Icon = GROUP_ICON[group]
                const attributes = place.attributes.filter((attribute) => ATTRIBUTE_GROUP[attribute.key] === group)
                if (attributes.length === 0) {
                  return (
                    <div key={group} className="card-surface overflow-hidden">
                      <div className="flex flex-wrap items-center gap-3 border-b border-border/70 bg-leaf/40 px-5 py-4">
                        <span className="grid size-10 place-items-center rounded-full bg-sand text-gold-deep">
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-xl font-semibold text-forest-deep">
                            {GROUP_LABEL[group]}
                          </h3>
                          <p className="text-xs text-muted-foreground">{GROUP_BLURB[group]}</p>
                        </div>
                        <StatusBadge status="unknown" size="sm" />
                      </div>
                      <p className="px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                        No {GROUP_LABEL[group].toLowerCase()} details have been recorded for{' '}
                        {place.name} yet. That is a gap in the record, not a judgement about the
                        place — you can help fill it with a community report.
                      </p>
                    </div>
                  )
                }
                return (
                  <div key={group} className="card-surface overflow-hidden">
                    <div className="flex flex-wrap items-center gap-3 border-b border-border/70 bg-leaf/40 px-5 py-4">
                      <span className="grid size-10 place-items-center rounded-full bg-forest text-ivory">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-xl font-semibold text-forest-deep">
                          {GROUP_LABEL[group]}
                        </h3>
                        <p className="text-xs text-muted-foreground">{GROUP_BLURB[group]}</p>
                      </div>
                      <span className="rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-forest-deep">
                        {attributes.length} {attributes.length === 1 ? 'detail' : 'details'} recorded
                      </span>
                    </div>
                    <ul className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                      {attributes.map((attribute) => (
                        <li
                          key={attribute.key}
                          className="flex h-full flex-col rounded-2xl border border-border/70 bg-background/70 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold text-ink">{attribute.label}</h4>
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full border border-border bg-card px-2.5 py-1 text-xs font-semibold text-ink">
                                {AVAILABILITY_LABEL[attribute.availability]}
                              </span>
                              <StatusBadge status={attribute.status} size="sm" />
                            </span>
                          </div>
                          <p className="mt-2 flex-1 text-[13px] leading-relaxed text-ink/80">
                            {attribute.note}
                          </p>
                          <p className="mt-3 border-t border-border/60 pt-2 text-xs leading-relaxed text-muted-foreground">
                            {attribute.source} · {formatUpdatedLong(attribute.updated)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-[#ecc3af] bg-[#fdf4ee] p-6 sm:p-7" aria-labelledby="missing-heading">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fbe1d3] text-[#95401f]">
                <CircleAlert className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow text-[#95401f]">Still missing</p>
                <h2 id="missing-heading" className="mt-1 font-display text-2xl font-semibold text-ink">
                  What this record does not tell you
                </h2>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {place.gaps.map((gap) => (
                <li key={gap} className="flex gap-2.5 text-sm leading-relaxed text-ink/85">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-[#c25a2f]" />
                  {gap}
                </li>
              ))}
            </ul>
            <Link
              href={`/report?place=${place.slug}&type=missing`}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full border border-[#dba58c] bg-card px-5 text-sm font-semibold text-[#95401f] transition hover:bg-[#fbe9df]"
            >
              Report missing information
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </section>

          <section className="card-surface p-6 sm:p-7" aria-labelledby="route-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow text-gold-deep">Route accessibility</p>
                <h2 id="route-heading" className="mt-2 font-display text-2xl font-semibold text-forest-deep sm:text-[1.7rem]">
                  {place.route.title}
                </h2>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusBadge status={place.route.status} />
                <span className="text-xs text-muted-foreground">
                  Updated {formatUpdated(place.route.updated)}
                </span>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink/80">{place.route.summary}</p>

            <ol className="relative mt-5 space-y-4 border-l border-dashed border-forest/25 pl-6">
              {place.route.steps.map((step, index) => (
                <li key={step.label} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 -left-[35px] grid size-6 place-items-center rounded-full border border-forest/25 bg-card text-xs font-bold text-forest"
                  >
                    {index + 1}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-ink">{step.label}</h3>
                    <StatusBadge status={step.status} size="sm" />
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink/80">{step.detail}</p>
                </li>
              ))}
            </ol>

            <p className="mt-5 flex items-start gap-2 rounded-2xl bg-leaf/60 p-3.5 text-xs leading-relaxed text-ink/80">
              <Route className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
              Route notes describe a sample approach on foot. Slopes, tides and temporary works can
              change conditions — confirm locally before relying on this route.
            </p>
          </section>

          <section className="card-surface p-6 sm:p-7" aria-labelledby="evidence-heading">
            <p className="eyebrow text-gold-deep">Evidence</p>
            <h2 id="evidence-heading" className="mt-2 font-display text-2xl font-semibold text-forest-deep sm:text-[1.7rem]">
              Sources behind this record
            </h2>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {sources.map((source) => (
                <li
                  key={source.source}
                  className="flex items-start gap-3 rounded-2xl border border-border/70 bg-background/70 p-4"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sand text-gold-deep">
                    <FileText className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{source.source}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {source.count} {source.count === 1 ? 'detail' : 'details'} · latest{' '}
                      {formatUpdatedLong(source.latest)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{DEMO_NOTICE}</p>
          </section>

          <PlaceTransport
            placeSlug={place.slug}
            placeName={place.name}
            regionId={place.regionId ?? 'kerala'}
          />

          <PlaceCrowd placeSlug={place.slug} placeName={place.name} />

          <PlaceReviews placeSlug={place.slug} placeName={place.name} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-label="Trip planning actions">
          <div className="card-surface p-5">
            <h2 className="font-display text-xl font-semibold text-forest-deep">Plan around this place</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Saved and trip items stay on this device for the prototype.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={askAiAboutPlace}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-forest px-4 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
              >
                <Sparkles className="size-4 text-gold" aria-hidden="true" />
                Ask AI about this place
              </button>

              {trips.length > 0 ? (
                <div className="rounded-2xl border border-border/80 bg-background/70 p-3">
                  <label htmlFor="trip-picker" className="text-xs font-semibold text-ink">
                    Add to a trip
                  </label>
                  <div className="mt-2 flex gap-2">
                    <select
                      id="trip-picker"
                      value={selectedTrip?.id ?? ''}
                      onChange={(event) => setSelectedTripId(event.target.value)}
                      className="h-10 min-w-0 flex-1 rounded-full border border-border bg-card px-3.5 text-sm text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                    >
                      {trips.map((trip) => (
                        <option key={trip.id} value={trip.id}>
                          {trip.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={addToSelectedTrip}
                      disabled={alreadyInTrip}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-gold px-4 text-sm font-semibold text-forest-night transition hover:bg-gold-soft disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Briefcase className="size-4" aria-hidden="true" />
                      {alreadyInTrip ? 'Added' : 'Add'}
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground" role="status">
                    {alreadyInTrip
                      ? `${place.name} is already in ${selectedTrip?.name}.`
                      : `Choose a trip, then add ${place.name}.`}
                  </p>
                </div>
              ) : (
                <Link
                  href="/trips"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-forest-deep transition hover:bg-leaf"
                >
                  <Briefcase className="size-4" aria-hidden="true" />
                  Create a trip first
                </Link>
              )}

              <button
                type="button"
                onClick={() => toggleCompare(place.slug)}
                aria-pressed={inCompare}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-forest-deep transition hover:bg-leaf"
              >
                <Layers className="size-4" aria-hidden="true" />
                {inCompare ? 'Remove from compare' : 'Compare with other places'}
              </button>

              <Link
                href={`/report?place=${place.slug}`}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-forest-deep transition hover:bg-leaf"
              >
                <CircleAlert className="size-4" aria-hidden="true" />
                Report information
              </Link>
            </div>
          </div>

          <div className="card-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-forest-deep">Record status</h2>
              <StatusBadge status={place.status} />
            </div>
            <p className="mt-2.5 text-[13px] leading-relaxed text-ink/80">
              {STATUS_META[place.status].description}
            </p>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between gap-3 border-t border-border/60 pt-2">
                <dt className="text-muted-foreground">Last updated</dt>
                <dd className="font-medium text-ink">{formatUpdatedLong(place.updated)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-border/60 pt-2">
                <dt className="text-muted-foreground">Details recorded as available</dt>
                <dd className="font-medium text-ink">
                  {countPositive(place)}{' '}
                  of {place.attributes.length}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-border/60 pt-2">
                <dt className="text-muted-foreground">Data type</dt>
                <dd className="font-medium text-ink">Demonstration record</dd>
              </div>
            </dl>
          </div>

          <div className="card-surface overflow-hidden">
            <div className="px-5 pt-5 pb-3">
              <h2 className="font-display text-xl font-semibold text-forest-deep">Address &amp; location</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">{place.address}</p>
            </div>
            <div className="px-3 pb-3">
              <DetailMap places={singlePlace} focusSlug={place.slug} className="h-[220px] w-full" />
            </div>
            <p className="px-5 pb-5 text-xs leading-relaxed text-muted-foreground">
              Map pin is approximate · {place.coords.lat.toFixed(4)}° N, {place.coords.lng.toFixed(4)}° E ·
              Tiles © OpenStreetMap contributors
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function PendingReports({ slug }: { slug: string }) {
  const { reports, hydrated } = useApp()
  const own = hydrated ? reports.filter((report) => report.placeSlug === slug) : []
  if (own.length === 0) return null
  return (
    <section className="rounded-3xl border border-[#e7d3aa] bg-[#f9eed9] p-5" aria-label="Your unreviewed reports">
      <h2 className="text-sm font-semibold text-[#7d5a1c]">Your unreviewed reports (saved on this device only)</h2>
      <ul className="mt-2 space-y-1.5 text-sm text-ink/85">
        {own.map((report) => (
          <li key={report.id}>
            {reportTypeLabel(report.type)}: {report.description}
          </li>
        ))}
      </ul>
    </section>
  )
}
