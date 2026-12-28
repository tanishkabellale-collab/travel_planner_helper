'use client'

import Link from 'next/link'
import { ArrowRight, Heart } from 'lucide-react'
import { useApp } from '@/components/app-provider'
import { PlaceCard } from '@/components/place-card'
import { getPlaceBySlug as getPlace } from '@/lib/data/places'

export function SavedView() {
  const { saved, hydrated } = useApp()
  const places = saved.map((slug) => getPlace(slug)).filter((place) => place !== undefined)

  return (
    <>
      <section className="border-b border-border/60 bg-leaf/40">
        <div className="container-page py-10 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="eyebrow text-gold-deep">
                <Heart className="size-3.5" aria-hidden="true" />
                Saved Places
              </p>
              <h1 className="mt-3 font-display text-[2.4rem] leading-[1.06] font-semibold tracking-[-0.015em] text-forest-deep sm:text-5xl">
                Your accessibility shortlist
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
                Places you have saved while exploring. Saved lists stay on this device for the
                prototype — phase 1 has no account sync.
              </p>
            </div>
            {hydrated && places.length > 0 && (
              <p className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-forest-deep">
                {places.length} saved {places.length === 1 ? 'place' : 'places'}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="container-page py-8 sm:py-10">
        {!hydrated ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <div className="h-[420px] animate-pulse rounded-3xl bg-leaf" />
            <div className="h-[420px] animate-pulse rounded-3xl bg-leaf" />
            <div className="h-[420px] animate-pulse rounded-3xl bg-leaf" />
          </div>
        ) : places.length === 0 ? (
          <div className="card-surface flex flex-col items-center gap-4 px-6 py-16 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-leaf text-forest">
              <Heart className="size-7" aria-hidden="true" />
            </span>
            <h2 className="font-display text-2xl font-semibold text-forest-deep sm:text-3xl">
              Nothing saved yet
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Tap the heart on any place to keep it here. Saved places are a handy shortlist before
              you compare them or add them to a trip.
            </p>
            <Link
              href="/accessible-travel"
              className="mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-ivory transition hover:bg-forest-deep"
            >
              Explore accessible places
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <h2 className="sr-only">Your saved places</h2>
            {places.map((place) => (
              <PlaceCard key={place!.slug} place={place!} />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
