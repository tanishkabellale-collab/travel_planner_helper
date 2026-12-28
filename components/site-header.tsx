'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  Accessibility,
  Activity,
  Bookmark,
  Briefcase,
  Bus,
  ChevronDown,
  Compass,
  Home,
  Layers,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useApp } from '@/components/app-provider'
import { REGION_META, useRegion } from '@/components/region-provider'
import { Logo } from '@/components/logo'
import { cn } from '@/lib/utils'

const FEATURES = [
  {
    label: 'Accessible Travel',
    description: 'Step-free places, clear evidence and calmer trip planning.',
    href: '/accessible-travel',
    icon: Accessibility,
    live: true,
  },
  {
    label: 'Travel Companions',
    description: 'Age-aware safety controls & private family/group planning.',
    href: '/companions',
    icon: Users,
    live: true,
  },
  {
    label: 'Local Transport',
    description: 'Accessibility-aware metro, ferry, rail & auto routes.',
    href: '/transport',
    icon: Bus,
    live: true,
  },
  {
    label: 'Review Trust',
    description: 'Sourced reviews, trust signals & human moderation.',
    href: '/accessible-travel#places',
    icon: ShieldCheck,
    live: true,
  },
  {
    label: 'Crowd Intelligence',
    description: 'Crowd levels, quieter windows & alternatives.',
    href: '/accessible-travel#places',
    icon: Activity,
    live: true,
  },
] as const

const NAV_LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/accessible-travel', label: 'Explore', icon: Compass },
] as const

const NAV_LINKS_END = [
  { href: '/assistant', label: 'AI Travel Assistant', icon: Sparkles },
  { href: '/trips', label: 'My Trips', icon: Briefcase },
  { href: '/saved', label: 'Saved Places', icon: Bookmark },
] as const

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  if (href === '/accessible-travel') return pathname === '/accessible-travel' || pathname.startsWith('/places')
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SiteHeader() {
  const pathname = usePathname()
  const { resetDemo } = useApp()
  const {
    profile,
    effectiveThemeRegion,
    setPreferredTheme,
    setActiveDestinationState,
  } = useRegion()
  const [mobileOpen, setMobileOpen] = useState(false)

  function switchRegionalUI(region: 'kerala' | 'uttar-pradesh') {
    setPreferredTheme(region)
    setActiveDestinationState(region)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-ivory/92 backdrop-blur-md supports-[backdrop-filter]:bg-ivory/85">
      <div className="container-page flex h-[72px] items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-leaf text-forest-deep'
                    : 'text-ink/80 hover:bg-leaf/60 hover:text-forest-deep',
                )}
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
              </Link>
            )
          })}

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-[popup-open]:bg-leaf data-[popup-open]:text-forest-deep',
                    pathname === '/accessible-travel'
                      ? 'text-ink/80 hover:bg-leaf/60'
                      : 'text-ink/80 hover:bg-leaf/60 hover:text-forest-deep',
                  )}
                />
              }
            >
              <Layers className="size-4" aria-hidden="true" />
              Features
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={10} className="w-[21rem] rounded-2xl p-2">
              <p className="px-3 pt-1.5 pb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Travelerly features
              </p>
              {FEATURES.map((feature) => (
                <DropdownMenuItem
                  key={feature.label}
                  render={<Link href={feature.href} />}
                  className="cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 focus:bg-leaf"
                >
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-forest text-ivory">
                    <feature.icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                      {feature.label}
                      <span className="rounded-full bg-leaf px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-forest">
                        Live
                      </span>
                    </span>
                    <span className="text-xs leading-relaxed text-muted-foreground">
                      {feature.description}
                    </span>
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {NAV_LINKS_END.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-leaf text-forest-deep'
                    : 'text-ink/80 hover:bg-leaf/60 hover:text-forest-deep',
                )}
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Regional UI switcher"
            className="hidden items-center rounded-full border border-border bg-sand/70 p-0.5 sm:inline-flex"
          >
            {(
              [
                ['kerala', 'Kerala'],
                ['uttar-pradesh', 'Uttar Pradesh'],
              ] as const
            ).map(([regionId, label]) => {
              const selected = effectiveThemeRegion === regionId
              return (
                <button
                  key={regionId}
                  type="button"
                  onClick={() => switchRegionalUI(regionId)}
                  aria-pressed={selected}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-semibold transition',
                    selected
                      ? 'bg-forest text-ivory shadow-xs'
                      : 'text-ink/80 hover:text-forest-deep',
                  )}
                >
                  {label}
                </button>
              )
            })}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label="Open profile menu"
                  className="flex items-center gap-1 rounded-full p-0.5 pr-1 transition hover:bg-leaf/70 focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              }
            >
              <span className="grid size-9 place-items-center rounded-full bg-forest text-xs font-bold tracking-wide text-ivory ring-2 ring-gold/70 ring-offset-2 ring-offset-background">
                G
              </span>
              <ChevronDown className="hidden size-4 text-ink/60 sm:block" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-2xl p-2">
              <div className="flex items-center gap-3 px-2 py-2">
                <span className="grid size-10 place-items-center rounded-full bg-forest text-sm font-bold text-ivory">
                  G
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{profile.displayName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {REGION_META[effectiveThemeRegion].name} UI · local demo
                  </p>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href="/profile" />} className="cursor-pointer rounded-lg px-2.5 py-2 focus:bg-leaf">
                <User className="size-4" aria-hidden="true" /> Profile &amp; regional theme
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/moderator" />} className="cursor-pointer rounded-lg px-2.5 py-2 focus:bg-leaf">
                <ShieldCheck className="size-4" aria-hidden="true" /> Moderation queue
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/saved" />} className="cursor-pointer rounded-lg px-2.5 py-2 focus:bg-leaf">
                <Bookmark className="size-4" aria-hidden="true" /> Saved places
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/trips" />} className="cursor-pointer rounded-lg px-2.5 py-2 focus:bg-leaf">
                <Briefcase className="size-4" aria-hidden="true" /> My trips
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/compare" />} className="cursor-pointer rounded-lg px-2.5 py-2 focus:bg-leaf">
                <Layers className="size-4" aria-hidden="true" /> Compare places
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/report" />} className="cursor-pointer rounded-lg px-2.5 py-2 focus:bg-leaf">
                <ShieldCheck className="size-4" aria-hidden="true" /> Report information
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={resetDemo}
                className="cursor-pointer rounded-lg px-2.5 py-2 text-[#95401f] focus:bg-[#fbe9df] focus:text-[#95401f]"
              >
                <RotateCcw className="size-4" aria-hidden="true" /> Reset demo data
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="grid size-10 place-items-center rounded-full border border-border bg-card text-forest-deep transition hover:bg-leaf xl:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[88vw] max-w-sm gap-0 bg-ivory p-0">
          <SheetHeader className="border-b border-border/70 px-5 py-5">
            <SheetTitle className="sr-only">Travelerly navigation menu</SheetTitle>
            <SheetDescription className="sr-only">
              Links to Home, Explore, Features, AI Travel Assistant, My Trips and Saved Places.
            </SheetDescription>
            <Logo />
          </SheetHeader>
          <nav aria-label="Mobile" className="scroll-slim flex-1 overflow-y-auto px-4 py-4">
            <div className="mb-4 rounded-2xl border border-border/70 bg-sand/50 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Regional UI
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['kerala', 'Kerala'],
                    ['uttar-pradesh', 'Uttar Pradesh'],
                  ] as const
                ).map(([regionId, label]) => {
                  const selected = effectiveThemeRegion === regionId
                  return (
                    <button
                      key={regionId}
                      type="button"
                      onClick={() => switchRegionalUI(regionId)}
                      aria-pressed={selected}
                      className={cn(
                        'rounded-xl px-3 py-2 text-xs font-semibold transition',
                        selected
                          ? 'bg-forest text-ivory'
                          : 'border border-border bg-card text-ink',
                      )}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              {[...NAV_LINKS, ...NAV_LINKS_END].map((item) => {
                const active = isActive(pathname, item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium transition',
                      active ? 'bg-leaf text-forest-deep' : 'text-ink hover:bg-leaf/60',
                    )}
                  >
                    <item.icon className="size-[18px]" aria-hidden="true" />
                    {item.label}
                  </Link>
                )
              })}
            </div>

            <p className="mt-6 px-3 pb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Features
            </p>
            <div className="flex flex-col gap-1">
              {FEATURES.map((feature) => (
                <Link
                  key={feature.label}
                  href={feature.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-start gap-3 rounded-xl bg-leaf/60 px-3 py-3"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-forest text-ivory">
                    <feature.icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                      {feature.label}
                      <span className="rounded-full bg-leaf px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-forest">
                        Live
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {feature.description}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </nav>
          <div className="border-t border-border/70 px-5 py-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Phase 1 prototype · Accessibility details are demonstration data.
            </p>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  )
}
