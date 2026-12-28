'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Accessibility, ArrowUpRight, Sparkles } from 'lucide-react'
import { Logo } from '@/components/logo'
import { useRegion } from '@/components/region-provider'
import { DEMO_NOTICE } from '@/lib/accessibility'

const EXPLORE_LINKS = [
  { href: '/accessible-travel', label: 'Accessible Travel' },
  { href: '/transport', label: 'Local Transport' },
  { href: '/companions', label: 'Travel Companions & Safety' },
  { href: '/assistant', label: 'AI Travel Assistant' },
  { href: '/saved', label: 'Saved Places' },
  { href: '/trips', label: 'My Trips' },
  { href: '/compare', label: 'Compare Places' },
  { href: '/report', label: 'Report Information' },
  { href: '/profile', label: 'Profile & Regional Theme' },
  { href: '/moderator', label: 'Moderation Queue' },
]

const LIVE_FEATURES = [
  { href: '/accessible-travel', label: 'Accessible Travel (F16)' },
  { href: '/transport', label: 'Local Transport (F19)' },
  { href: '/companions', label: 'Companion Safety (F18)' },
  { href: '/accessible-travel#places', label: 'Review Trust (F11)' },
  { href: '/accessible-travel#places', label: 'Crowd Intelligence (F13)' },
]

export function SiteFooter() {
  const { effectiveThemeRegion } = useRegion()
  const isUP = effectiveThemeRegion === 'uttar-pradesh'

  return (
    <footer className="relative overflow-hidden bg-forest-deep text-ivory">
      <Image
        src={
          isUP
            ? '/images/uttar-pradesh/bara-imambara-lucknow.jpg'
            : '/images/kerala/kerala-mural.jpg'
        }
        alt=""
        aria-hidden="true"
        width={560}
        height={315}
        className="pointer-events-none absolute -right-16 -bottom-4 hidden w-[400px] rotate-[-4deg] rounded-3xl opacity-[0.22] [mask-image:linear-gradient(to_left,black_25%,transparent_90%)] select-none lg:block"
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_120%_at_0%_0%,rgba(198,155,85,0.16),transparent_55%)]" />

      <div className="container-page relative z-10 grid gap-10 py-14 lg:grid-cols-[1.35fr_0.85fr_0.85fr_1.15fr] lg:gap-12">
        <div>
          <Logo variant="light" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-ivory/75">
            {isUP
              ? 'An accessible travel companion for Uttar Pradesh and Kerala — evidence-led accessibility, crowd patterns, transport routes and safety.'
              : 'A travel companion for Kerala and Uttar Pradesh that puts accessibility information first — clear labels, evidence you can read, and honest gaps.'}
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/5 px-3.5 py-2 text-xs font-medium text-gold-soft">
            <Accessibility className="size-4" aria-hidden="true" />
            {isUP ? 'Uttar Pradesh & Kerala · Travelerly' : 'Kerala & Uttar Pradesh · Travelerly'}
          </div>
        </div>

        <div>
          <h2 className="font-display text-lg font-medium text-ivory">Explore</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
            {EXPLORE_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex items-center gap-1 rounded-md transition-colors hover:text-gold-soft"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-lg font-medium text-ivory">Features</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
            {LIVE_FEATURES.map((feature) => (
              <li key={feature.label}>
                <Link
                  href={feature.href}
                  className="inline-flex items-center gap-1.5 rounded-md font-medium text-gold-soft transition-colors hover:text-ivory"
                >
                  {feature.label}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/assistant"
            className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-xs font-medium text-ivory/85 transition hover:border-gold/60 hover:text-gold-soft"
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            Ask the AI assistant
          </Link>
        </div>

        <div>
          <h2 className="font-display text-lg font-medium text-ivory">About this prototype</h2>
          <p className="mt-4 text-sm leading-relaxed text-ivory/75">{DEMO_NOTICE}</p>
          <p className="mt-3 text-sm leading-relaxed text-ivory/60">
            Status labels — Verified, Provider Reported, Community Reported, Not Verified, Unknown
            and Needs Rechecking — describe the evidence, not a guarantee.
          </p>
          <Link
            href="/#status-guide"
            className="mt-4 inline-flex items-center gap-1 rounded-md text-sm font-medium text-gold-soft underline decoration-gold/50 underline-offset-4 transition hover:text-ivory"
          >
            What each label means
          </Link>
        </div>
      </div>

      <div className="relative z-10 border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-ivory/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Travelerly · Explore · Plan · Travel</p>
          <p>Phase 1 frontend prototype · Kerala, India · No live AI or booking services connected</p>
        </div>
      </div>
    </footer>
  )
}
