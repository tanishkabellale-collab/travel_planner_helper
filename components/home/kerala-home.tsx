import Image from 'next/image'
import Link from 'next/link'
import {
  Accessibility,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  FileText,
  Info,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { CategoryCards } from '@/components/category-cards'
import { PlaceCard } from '@/components/place-card'
import { SearchBar } from '@/components/search-bar'
import { StatusBadge } from '@/components/status-badge'
import { CATEGORIES, DEMO_NOTICE, STATUS_META } from '@/lib/accessibility'
import { PLACES, PLACE_BY_SLUG } from '@/lib/places'
import type { AccessibilityStatus } from '@/lib/types'

const STATUS_ORDER: AccessibilityStatus[] = [
  'verified',
  'provider',
  'community',
  'not-verified',
  'unknown',
  'recheck',
]

const FEATURED_SLUGS = ['fort-kochi', 'mattancherry-palace', 'alappuzha-backwaters']

const STEPS = [
  {
    icon: Search,
    title: 'Search by destination and need',
    text: 'Pick a category, then filter by mobility, vision, hearing or sensory details. Results only match where a positive entry is recorded.',
  },
  {
    icon: FileText,
    title: 'Read the evidence, not a badge',
    text: 'Each detail shows its status, the source it came from and when it was last updated — so you can judge how much to rely on it.',
  },
  {
    icon: Briefcase,
    title: 'Save, compare and plan',
    text: 'Keep places for later, compare up to three side by side and add them to a trip. Missing details stay visible instead of being hidden.',
  },
]

export function KeralaHome() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-forest-night">
        <Image
          src="/images/kerala/fort-kochi-fishing-nets.jpg"
          alt="Chinese fishing nets silhouetted against a glowing sunset over the water in Fort Kochi"
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-night/95 via-forest-deep/80 to-forest-night/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-night/85 via-forest-night/10 to-forest-night/40"
        />

        <div className="container-page relative pt-16 pb-36 sm:pt-20 lg:pt-24 lg:pb-44">
          <div className="max-w-3xl text-ivory">
            <p className="eyebrow animate-rise text-gold-soft">
              <span className="h-px w-8 bg-gold" aria-hidden="true" />
              Kerala · Backwaters &amp; Green Escapes
            </p>
            <h1
              className="animate-rise mt-5 font-display text-[2.65rem] leading-[1.04] font-semibold tracking-[-0.02em] text-balance sm:text-6xl lg:text-[4.35rem]"
              style={{ animationDelay: '80ms' }}
            >
              Kerala, made for <span className="text-gold italic">every</span> traveller.
            </h1>
            <p
              className="animate-rise mt-6 max-w-xl text-base leading-relaxed text-ivory/85 sm:text-lg"
              style={{ animationDelay: '160ms' }}
            >
              From Fort Kochi&apos;s waterfront to Alappuzha&apos;s backwaters, read clearly labelled
              accessibility details before you go — including the things nobody has checked yet.
            </p>
            <div
              className="animate-rise mt-8 flex flex-wrap gap-3"
              style={{ animationDelay: '240ms' }}
            >
              <Link
                href="/accessible-travel"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-forest-night shadow-[0_18px_40px_-18px_rgba(198,155,85,0.9)] transition hover:bg-gold-soft"
              >
                Explore accessible places
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/assistant"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 text-sm font-semibold text-ivory backdrop-blur-sm transition hover:border-gold/60 hover:bg-white/10"
              >
                <Sparkles className="size-4 text-gold" aria-hidden="true" />
                Ask the assistant
              </Link>
            </div>

            <ul
              className="animate-rise mt-9 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] text-ivory/80"
              style={{ animationDelay: '320ms' }}
            >
              <li className="flex items-center gap-2">
                <BadgeCheck className="size-4 text-gold" aria-hidden="true" />
                {PLACES.length} sample places across Kerala
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-gold" aria-hidden="true" />
                Six honest status labels
              </li>
              <li className="flex items-center gap-2">
                <Accessibility className="size-4 text-gold" aria-hidden="true" />
                Mobility, vision, hearing &amp; sensory detail
              </li>
            </ul>
          </div>
        </div>
      </section>

      <div className="container-page relative z-10 -mt-24">
        <SearchBar className="mx-auto max-w-5xl" />
      </div>

      <section className="container-page pt-14 sm:pt-16" aria-labelledby="home-categories">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-gold-deep">Start with what you need</p>
            <h2 id="home-categories" className="mt-2 font-display text-3xl font-semibold text-forest-deep sm:text-4xl">
              Five ways into your trip
            </h2>
          </div>
          <Link
            href="/accessible-travel"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-forest transition hover:bg-leaf"
          >
            Open the full explorer
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <CategoryCards />
      </section>

      <section id="status-guide" className="container-page scroll-mt-24 pt-16 sm:pt-20">
        <div className="rounded-[2.5rem] border border-border/70 bg-sand/75 px-6 py-11 sm:px-10 lg:px-14 lg:py-14">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-start lg:gap-14">
            <div>
              <p className="eyebrow text-gold-deep">Evidence, not guesswork</p>
              <h2 className="mt-3 font-display text-3xl leading-tight font-semibold text-forest-deep sm:text-[2.6rem]">
                Every label tells you where the information came from.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-ink/80">
                Accessibility details are never shown as a simple “yes” or “no”. Each one carries a
                status, a source and a date, so you can see how much weight to give it before you
                plan your day.
              </p>
              <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-gold/35 bg-gold-soft/60 p-4 text-[13px] leading-relaxed text-ink/85">
                <Info className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden="true" />
                <p>
                  <span className="font-semibold text-gold-deep">Demonstration data.</span>{' '}
                  {DEMO_NOTICE.replace('Demonstration data: ', '')}
                </p>
              </div>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2">
              {STATUS_ORDER.map((status) => (
                <li
                  key={status}
                  className="flex h-full flex-col gap-2 rounded-2xl border border-border/80 bg-card p-4"
                >
                  <StatusBadge demo={false} status={status} />
                  <p className="text-[13px] leading-relaxed text-ink/80">
                    {STATUS_META[status].description}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="container-page pt-16 sm:pt-20" aria-labelledby="home-featured">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-gold-deep">A first look at Kerala</p>
            <h2 id="home-featured" className="mt-2 font-display text-3xl font-semibold text-forest-deep sm:text-4xl">
              Places with a record you can read
            </h2>
          </div>
          <Link
            href="/accessible-travel#places"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-forest transition hover:bg-leaf"
          >
            See all {PLACES.length} Kerala places
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {FEATURED_SLUGS.map((slug) => {
            const place = PLACE_BY_SLUG[slug]
            return place ? <PlaceCard key={slug} place={place} /> : null
          })}
        </div>
      </section>

      <section className="container-page pt-16 sm:pt-20" aria-labelledby="home-how">
        <div className="mb-6 max-w-3xl">
          <p className="eyebrow text-gold-deep">How Travelerly works</p>
          <h2 id="home-how" className="mt-2 font-display text-3xl font-semibold text-forest-deep sm:text-4xl">
            Plan with confidence in three calm steps
          </h2>
        </div>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.title} className="card-surface flex flex-col gap-3 p-6">
              <span className="grid size-11 place-items-center rounded-full bg-leaf text-forest">
                <step.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-xl font-semibold text-ink">{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink/80">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page pt-16 sm:pt-20">
        <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-forest-deep px-6 py-12 text-ivory sm:px-10 lg:px-14 lg:py-16">
          <Image
            src="/images/kerala/kerala-mural.jpg"
            alt=""
            aria-hidden="true"
            width={620}
            height={349}
            className="pointer-events-none absolute top-1/2 right-[-6rem] -z-10 w-[420px] -translate-y-1/2 rotate-[-5deg] rounded-3xl opacity-45 shadow-2xl sm:right-[-3rem] lg:w-[520px]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-deep via-forest-deep/90 to-forest-deep/20"
          />
          <div className="max-w-xl">
            <p className="eyebrow text-gold-soft">Accessible Travel · Feature 16</p>
            <h2 className="mt-3 font-display text-3xl leading-tight font-semibold text-balance sm:text-[2.6rem]">
              Find places that match your accessibility needs.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ivory/80">
              Filter by the details that actually matter to you, see what is still missing, and keep
              your shortlist in one place. The central assistant can explain each match and suggest
              alternatives.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/accessible-travel"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-forest-night transition hover:bg-gold-soft"
              >
                Start exploring
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/report"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-semibold text-ivory transition hover:border-gold/60 hover:bg-white/5"
              >
                Report accessibility information
              </Link>
            </div>
            <p className="mt-5 text-xs text-ivory/60">
              {CATEGORIES.length} categories · {PLACES.length} Kerala demo records · Regional UP mode also available
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
