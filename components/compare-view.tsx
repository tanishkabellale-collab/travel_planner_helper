'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Fragment } from 'react'
import { ArrowRight, Layers, Plus, X } from 'lucide-react'
import { useApp } from '@/components/app-provider'
import { StatusBadge } from '@/components/status-badge'
import { AVAILABILITY_LABEL, formatUpdatedLong, getAttribute } from '@/lib/accessibility'
import { CROWD_DATA_TYPE_META, CROWD_LEVEL_META } from '@/lib/crowd/analytics'
import { getCrowdSummary } from '@/lib/data/crowd'
import { getPlaceBySlug as getPlace } from '@/lib/data/places'
import type { FilterKey } from '@/lib/types'

const ROW_GROUPS: { title: string; rows: { key: FilterKey; label: string }[] }[] = [
  {
    title: 'Mobility',
    rows: [
      { key: 'step-free', label: 'Step-free entrance' },
      { key: 'ramp', label: 'Ramp available' },
      { key: 'lift', label: 'Lift or elevator' },
      { key: 'doorway', label: 'Wide doorways (90 cm+)' },
      { key: 'toilet', label: 'Accessible toilet' },
      { key: 'parking', label: 'Accessible parking' },
      { key: 'seating', label: 'Seating available' },
    ],
  },
  {
    title: 'Vision',
    rows: [
      { key: 'braille', label: 'Braille signage' },
      { key: 'audio', label: 'Audio assistance' },
      { key: 'tactile', label: 'Tactile paths' },
      { key: 'contrast', label: 'High-contrast signage' },
    ],
  },
  {
    title: 'Hearing',
    rows: [
      { key: 'visual-alerts', label: 'Visual alerts' },
      { key: 'sign-language', label: 'Sign-language support' },
      { key: 'hearing-loop', label: 'Hearing assistance' },
    ],
  },
  {
    title: 'Sensory & cognitive',
    rows: [
      { key: 'quiet', label: 'Quiet spaces' },
      { key: 'sensory-info', label: 'Sensory information' },
      { key: 'clear-signage', label: 'Clear, simple signage' },
    ],
  },
]

export function CompareView() {
  const { compare, hydrated, removeCompare, clearCompare } = useApp()
  const places = compare.map((slug) => getPlace(slug)).filter((place) => place !== undefined)

  return (
    <>
      <section className="border-b border-border/60 bg-leaf/40">
        <div className="container-page py-10 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="eyebrow text-gold-deep">
                <Layers className="size-3.5" aria-hidden="true" />
                Compare places
              </p>
              <h1 className="mt-3 font-display text-[2.4rem] leading-[1.06] font-semibold tracking-[-0.015em] text-forest-deep sm:text-5xl">
                See the differences side by side
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
                Up to three places, compared detail by detail. “Unknown” means nobody has
                recorded it — it does not mean the facility is missing.
              </p>
            </div>
            {hydrated && places.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-forest-deep transition hover:bg-leaf"
              >
                <X className="size-4" aria-hidden="true" />
                Clear comparison
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="container-page py-8 sm:py-10">
        {!hydrated ? (
          <div className="h-[520px] animate-pulse rounded-3xl bg-leaf" />
        ) : places.length === 0 ? (
          <div className="card-surface flex flex-col items-center gap-4 px-6 py-16 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-leaf text-forest">
              <Layers className="size-7" aria-hidden="true" />
            </span>
            <h2 className="font-display text-2xl font-semibold text-forest-deep sm:text-3xl">
              Nothing to compare yet
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Choose “Compare” on any place card or place record to add it here. You can compare up
              to three places at once.
            </p>
            <Link
              href="/accessible-travel"
              className="mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
            >
              Find places to compare
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-2 text-xs text-muted-foreground sm:hidden">Swipe the table sideways to see every place.</p>
            <div tabIndex={0} role="region" aria-label="Comparison table" className="scroll-slim overflow-x-auto rounded-3xl border border-border/80 bg-card shadow-[0_24px_60px_-40px_rgba(20,42,28,0.5)]">
              <table className="w-full min-w-[560px] sm:min-w-[760px] border-collapse text-left text-sm">
                <caption className="sr-only">
                  Comparison of accessibility details for {places.map((place) => place!.name).join(', ')}.
                  All records are demonstration data.
                </caption>
                <thead>
                  <tr className="border-b border-border/70 bg-leaf/40 align-top">
                    <th scope="col" className="w-[120px] px-3 py-5 sm:w-[220px] sm:px-5 text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
                      Accessibility detail
                    </th>
                    {places.map((place) => (
                      <th key={place!.slug} scope="col" className="min-w-[210px] px-5 py-5 align-top">
                        <div className="relative h-28 w-full overflow-hidden rounded-2xl bg-leaf">
                          <Image
                            src={place!.images[0].src}
                            alt=""
                            fill
                            sizes="240px"
                            className="object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeCompare(place!.slug)}
                            aria-label={`Remove ${place!.name} from comparison`}
                            className="absolute top-2 right-2 grid size-8 place-items-center rounded-full border border-white/60 bg-card/90 text-forest shadow-sm backdrop-blur transition hover:bg-card"
                          >
                            <X className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                        <Link
                          href={`/places/${place!.slug}`}
                          className="mt-3 block font-display text-xl leading-snug font-semibold text-ink underline-offset-4 hover:text-forest-deep hover:underline"
                        >
                          {place!.name}
                        </Link>
                        <p className="mt-1 text-xs font-normal text-muted-foreground">{place!.area}</p>
                        <div className="mt-2">
                          <StatusBadge status={place!.status} size="sm" />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border/60">
                    <th scope="row" className="px-5 py-3.5 text-[13px] font-semibold text-ink">
                      Last updated
                    </th>
                    {places.map((place) => (
                      <td key={place!.slug} className="px-5 py-3.5 text-[13px] text-ink/80">
                        {formatUpdatedLong(place!.updated)}
                      </td>
                    ))}
                  </tr>

                  {ROW_GROUPS.map((group) => (
                    <Fragment key={group.title}>
                      <tr className="bg-sand/60">
                        <th
                          scope="colgroup"
                          colSpan={places.length + 1}
                          className="px-5 py-2.5 text-xs font-bold tracking-[0.16em] text-gold-deep uppercase"
                        >
                          {group.title}
                        </th>
                      </tr>
                      {group.rows.map((row) => (
                        <tr key={row.key} className="border-t border-border/50">
                          <th scope="row" className="px-5 py-3 text-[13px] font-medium text-ink">
                            {row.label}
                          </th>
                          {places.map((place) => {
                            const attribute = getAttribute(place!, row.key)
                            return (
                              <td key={place!.slug} className="px-5 py-3 align-top">
                                {attribute ? (
                                  <div>
                                    <p className="mb-1 text-sm font-semibold text-ink">{AVAILABILITY_LABEL[attribute.availability]}</p>
                                    <StatusBadge status={attribute.status} size="sm" />
                                    <p className="mt-1.5 text-xs leading-relaxed text-ink/75">
                                      {attribute.note}
                                    </p>
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                                    Unknown
                                  </span>
                                )}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </Fragment>
                  ))}

                  <tr className="border-t border-border/60 bg-background/60">
                    <th scope="row" className="px-5 py-4 align-top text-[13px] font-semibold text-ink">
                      Crowd intelligence
                    </th>
                    {places.map((place) => {
                      const crowd = getCrowdSummary(place!.slug)
                      const meta = CROWD_LEVEL_META[crowd.currentLevel]
                      return (
                        <td key={place!.slug} className="px-5 py-4 align-top text-xs">
                          <span className={`inline-block rounded-full border px-2.5 py-0.5 font-semibold ${meta.chip}`}>
                            {meta.label}
                          </span>
                          <p className="mt-1.5 text-muted-foreground">
                            {CROWD_DATA_TYPE_META[crowd.dataType].label}
                          </p>
                          {crowd.quietPeriods[0] && (
                            <p className="mt-1 text-ink/80">Quieter: {crowd.quietPeriods[0]}</p>
                          )}
                        </td>
                      )
                    })}
                  </tr>

                  <tr className="border-t border-border/60 bg-background/60">
                    <th scope="row" className="px-5 py-4 align-top text-[13px] font-semibold text-ink">
                      Known gaps
                    </th>
                    {places.map((place) => (
                      <td key={place!.slug} className="px-5 py-4 align-top">
                        <ul className="space-y-1.5">
                          {place!.gaps.slice(0, 2).map((gap) => (
                            <li key={gap} className="flex gap-2 text-xs leading-relaxed text-ink/80">
                              <span aria-hidden="true" className="mt-1.5 size-1 shrink-0 rounded-full bg-[#c25a2f]" />
                              {gap}
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                All records are demonstration data created for this prototype — not verified
                real-world claims.
              </p>
              {places.length < 3 && (
                <Link
                  href="/accessible-travel"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-forest-deep transition hover:bg-leaf"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Add another place ({places.length}/3)
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </>
  )
}
