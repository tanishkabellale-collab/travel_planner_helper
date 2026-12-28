'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useMemo } from 'react'
import {
  ArrowUpRight,
  CircleAlert,
  FileText,
  Info,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { AssistantChat, type AssistantSeed } from '@/components/assistant/assistant-chat'
import { StatusBadge } from '@/components/status-badge'
import { getPlaceBySlug as getPlace } from '@/lib/data/places'

const CAPABILITIES = [
  {
    icon: Search,
    title: 'Search by access need',
    text: 'Step-free entrances, ramps, lifts, accessible toilets, parking, seating and more.',
  },
  {
    icon: Layers,
    title: 'Compare places',
    text: 'Ask how two stays or restaurants differ on the details that matter to you.',
  },
  {
    icon: CircleAlert,
    title: 'Surface the gaps',
    text: 'See which details are Unknown, Not Verified or queued for rechecking.',
  },
  {
    icon: FileText,
    title: 'Show its sources',
    text: 'Every answer lists the sample records, statuses and dates behind it.',
  },
]

export function AssistantPage() {
  const searchParams = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const placeSlug = searchParams.get('place') ?? undefined
  const contextPlace = placeSlug ? getPlace(placeSlug) : undefined

  const seed = useMemo<AssistantSeed | undefined>(
    () => (q ? { prompt: q, nonce: 1, placeSlug } : undefined),
    [q, placeSlug],
  )

  return (
    <>
      <section className="border-b border-border/60 bg-leaf/40">
        <div className="container-page py-10 sm:py-12">
          <div className="max-w-3xl">
            <p className="eyebrow text-gold-deep">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Central AI Travel Assistant · Kerala &amp; Uttar Pradesh
            </p>
            <h1 className="mt-3 font-display text-[2.4rem] leading-[1.06] font-semibold tracking-[-0.015em] text-forest-deep text-balance sm:text-5xl">
              Ask about access, transport, crowds &amp; reviews.
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink/80">
              One central assistant grounded in Travelerly&apos;s shared records for Kerala and
              Uttar Pradesh. Uses Google Gemini when configured on the server, or a deterministic
              grounded fallback — never inventing missing facilities, fares, or live queues.
            </p>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <section
          aria-label="Accessibility assistant conversation"
          className="flex h-[calc(100vh-13rem)] max-h-[780px] min-h-[560px] flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-[0_30px_70px_-42px_rgba(20,42,28,0.55)]"
        >
          <header className="flex items-start gap-3 bg-gradient-to-br from-forest via-forest to-forest-deep px-5 py-4 text-ivory">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold text-forest-night">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl leading-snug font-semibold">
                Find places that match your accessibility needs.
              </h2>
              <p className="mt-1 text-xs text-ivory/70">
                Grounded assistant · Kerala &amp; Uttar Pradesh · Accessibility, Transport, Crowd &amp; Reviews
              </p>
            </div>
            <span className="hidden shrink-0 rounded-full border border-white/20 px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-gold-soft uppercase sm:inline-flex">
              Grounded
            </span>
          </header>

          <AssistantChat
            variant="page"
            contextPlaceSlug={contextPlace?.slug}
            seed={seed}
            onResetAvailable
            className="min-h-0 flex-1"
          />
        </section>

        <aside className="space-y-4">
          {contextPlace && (
            <div className="card-surface p-5">
              <p className="eyebrow text-gold-deep">Current place</p>
              <h2 className="mt-2 font-display text-xl font-semibold text-forest-deep">
                {contextPlace.name}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">{contextPlace.area}</p>
              <div className="mt-3">
                <StatusBadge status={contextPlace.status} size="sm" />
              </div>
              <Link
                href={`/places/${contextPlace.slug}`}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline-offset-4 hover:underline"
              >
                Open the full record
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          )}

          <div className="card-surface p-5">
            <h2 className="font-display text-xl font-semibold text-forest-deep">What it can do</h2>
            <ul className="mt-3 space-y-3.5">
              {CAPABILITIES.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-leaf text-forest">
                    <item.icon className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-gold/35 bg-gold-soft/45 p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-gold-deep">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Honest by design
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink/80">
              This assistant never invents an accessibility claim. If the sample record does not
              contain a detail, it says so and offers a better-documented alternative instead.
            </p>
            <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              Phase 1 prototype: responses are rule-based mock answers, not AI-generated.
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}
