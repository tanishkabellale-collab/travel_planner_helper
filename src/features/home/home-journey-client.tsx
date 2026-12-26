"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Accessibility,
  ArrowRight,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  Flag,
  PhoneCall,
  Search,
  ShieldCheck,
  Stethoscope,
  Wifi,
  Zap,
} from "lucide-react";
import type { PlaceSummary } from "@/lib/types";
import { EMERGENCY_HELPLINES, FACT_KEY_MAP } from "@/lib/constants";
import { STATE_THEME_LIST } from "@/themes";
import { cn, formatFactValue, formatShortDate } from "@/lib/utils";
import { useTravelerlyTheme } from "@/components/theme-provider";
import { DemoBadge, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";

// Dynamically load WebGL scene AFTER initial text paint (never blocks SSR or LCP text)
const GhatsSceneBackground = dynamic(
  () => import("./ghats-scene").then((m) => m.GhatsSceneBackground),
  { ssr: false }
);

const QUICK_CHIPS = [
  { label: "Doctor", type: "doctor", icon: Stethoscope },
  { label: "WiFi", type: "wifi", icon: Wifi },
  { label: "Charging", type: "charging", icon: Zap },
  { label: "Accessible", type: "access", icon: Accessibility },
] as const;

const WHAT_TO_CHECK = [
  {
    title: "Doctors & Clinics",
    line: "Languages, fees, and cashless billing with check dates and sources.",
    href: "/doctors",
    icon: Stethoscope,
  },
  {
    title: "Accessibility",
    line: "Step-free entry, ramps, lifts, and measured door width — unknown stays unknown.",
    href: "/accessibility",
    icon: Accessibility,
  },
  {
    title: "WiFi Spots",
    line: "Observed download speed, sign-in method, and free/paid status.",
    href: "/wifi",
    icon: Wifi,
  },
  {
    title: "Charging Points",
    line: "Device charging outlets only (never EV car chargers), checked port counts.",
    href: "/charging",
    icon: Zap,
  },
] as const;

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Report",
    body: "Any traveller submits a change on the ground. Public facts never change while a report is pending.",
    icon: Flag,
  },
  {
    step: "02",
    title: "Review",
    body: "Admins compare previous vs proposed values alongside the source note and check reference.",
    icon: ClipboardCheck,
  },
  {
    step: "03",
    title: "Verified",
    body: "Approved updates publish with a new check date, source credit, and permanent audit log entry.",
    icon: ShieldCheck,
  },
] as const;

const FAQS = [
  {
    q: "Is Travelerly a booking website?",
    a: "No. Travelerly provides verified, source-backed local travel facts so you can decide where to stay, eat, pay, heal, and move.",
  },
  {
    q: "Why do some fields say Unknown instead of No?",
    a: "Because we never guess. If a ramp, lift, door width, or fee has not been checked on site or cited from an official source, it stays Unknown.",
  },
  {
    q: "Which places right now are real vs demo?",
    a: "Records marked 'Demo data' use invented names and facts for testing. Imported OpenStreetMap Pune records link directly to OpenStreetMap (ODbL) and start as 'Needs verification'.",
  },
  {
    q: "Can a website track my location in the background?",
    a: "No. On /safety, your location only leaves your device if you explicitly press Share current location once.",
  },
] as const;

export function HomeJourneyClient({
  featuredPlace,
  punePlaces,
}: {
  featuredPlace: PlaceSummary | null;
  punePlaces: PlaceSummary[];
}) {
  const router = useRouter();
  const { themeId, theme, setThemeId, shouldAnimate } = useTravelerlyTheme();
  const [query, setQuery] = useState("");
  const [selectedChip, setSelectedChip] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [sceneMounted, setSceneMounted] = useState(false);

  // Defer WebGL initialization until after first paint
  useEffect(() => {
    const id = window.setTimeout(() => setSceneMounted(true), 80);
    return () => window.clearTimeout(id);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (selectedChip) params.set("type", selectedChip);
    const qs = params.toString();
    router.push(qs ? `/explore?${qs}` : "/explore");
  }

  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* Real fixed 3D WebGL background (Maharashtra Western Ghats & Hill Fort) */}
      {sceneMounted ? (
        <GhatsSceneBackground theme={theme} shouldAnimate={shouldAnimate} />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background: `linear-gradient(180deg, ${theme.scene.skyTop} 0%, ${theme.scene.skyBottom} 64%, ${theme.cssVars["--bg"]} 100%)`,
          }}
        />
      )}

      {/* Calm contrast vignette ensuring >= 4.5:1 text readability at every scroll position */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            "linear-gradient(180deg, rgba(14,17,22,0.28) 0%, rgba(14,17,22,0.18) 42%, rgba(14,17,22,0.68) 80%, rgba(14,17,22,0.92) 100%)",
        }}
      />

      {/* Foreground Content */}
      <div className="relative z-10">
        {/* 1. HERO (Full Screen) */}
        <section className="flex min-h-[100svh] items-center px-4 pt-24 pb-12 sm:px-6">
          <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="max-w-[660px]">
              <h1 className="font-heading text-[48px] font-semibold leading-[1.04] tracking-[-0.02em] text-[var(--text)] sm:text-[68px]">
                Know before you go
              </h1>
              <p className="mt-4 max-w-[540px] text-[18px] leading-relaxed text-[var(--text)]/88 sm:text-[20px]">
                Verified, source-backed local facts for India — doctors, WiFi,
                charging, and accessibility. Starting in Pune.
              </p>

              <form onSubmit={handleSearch} className="mt-8 space-y-3" role="search">
                <div className="dusk-glass flex flex-col gap-2 rounded-[14px] p-2 sm:flex-row">
                  <div className="relative flex-1 min-w-0">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search places or areas in Pune"
                      aria-label="Search places in Pune"
                      className="min-h-[44px] w-full rounded-[10px] bg-[var(--surface-raised)]/80 pl-10 pr-3 text-[15px] text-[var(--text)] placeholder:text-[var(--muted)] outline-none"
                    />
                  </div>
                  <Button type="submit" variant="primary" className="shrink-0">
                    Search
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2" role="group" aria-label="Category quick filter">
                  {QUICK_CHIPS.map((chip) => {
                    const Icon = chip.icon;
                    const active = selectedChip === chip.type;
                    return (
                      <button
                        key={chip.type}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setSelectedChip((prev) =>
                            prev === chip.type ? "" : chip.type
                          )
                        }
                        className={cn(
                          "inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-medium transition-colors cursor-pointer",
                          active
                            ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                            : "border-[var(--hairline-strong)] bg-[var(--surface)]/75 text-[var(--text)] hover:bg-[var(--surface-raised)]"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>
              </form>
            </div>

            {/* One glass card showing a REAL imported OSM record */}
            {featuredPlace ? (
              <aside className="dusk-glass rounded-[16px] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {featuredPlace.is_demo ? (
                    <DemoBadge />
                  ) : (
                    <span className="text-[12px] font-medium text-[var(--muted)]">
                      Real record · {featuredPlace.source_name ?? "OpenStreetMap"}
                    </span>
                  )}
                  <StatusBadge status={featuredPlace.overall_status} />
                </div>
                <h2 className="mt-3 font-heading text-[28px] font-semibold leading-snug text-[var(--text)]">
                  {featuredPlace.name}
                </h2>
                <p className="mt-1 text-[14px] text-[var(--muted)]">
                  {featuredPlace.address || `${featuredPlace.city}, ${featuredPlace.state}`}
                </p>

                <dl className="mt-4 grid grid-cols-2 gap-2.5 text-[14px]">
                  {(featuredPlace.facts.length > 0
                    ? [...featuredPlace.facts]
                        .sort((a, b) => (a.status === "unknown" ? 1 : 0) - (b.status === "unknown" ? 1 : 0))
                        .slice(0, 4)
                    : [
                        {
                          id: "placeholder-type",
                          key: "category",
                          value: featuredPlace.type,
                          unit: null,
                        },
                      ]
                  ).map((f) => (
                    <div
                      key={f.id}
                      className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/55 p-3"
                    >
                      <dt className="text-[12px] text-[var(--muted)]">
                        {FACT_KEY_MAP.get(f.key)?.label ?? f.key.replace(/_/g, " ")}
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--text)] tabular-nums">
                        {formatFactValue(f.value, f.unit)}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3 text-[13px]">
                  <span className="text-[var(--muted)]">
                    Licence: {featuredPlace.source_licence ?? "ODbL"}
                  </span>
                  <Link
                    href={`/places/${featuredPlace.id}`}
                    className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                  >
                    Inspect record
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </aside>
            ) : null}
          </div>
        </section>

        {/* 2. WHAT YOU CAN CHECK (4 large cards) */}
        <section className="section-rhythm px-4 sm:px-6">
          <div className="mx-auto max-w-[1200px]">
            <h2 className="font-heading text-[36px] font-semibold tracking-[-0.015em] text-[var(--text)] sm:text-[42px]">
              What you can check
            </h2>
            <p className="mt-2 max-w-[540px] text-[16px] text-[var(--muted)]">
              Every category reads from the same source-backed records with no
              sponsored placements.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {WHAT_TO_CHECK.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.href}
                    href={card.href}
                    className="dusk-glass group flex flex-col rounded-[16px] p-6 transition-colors hover:bg-[var(--surface-raised)]/85"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)]/70 text-[var(--accent)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-heading text-[24px] font-semibold text-[var(--text)]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-[15px] text-[var(--muted)]">
                      {card.line}
                    </p>
                    <span className="mt-auto pt-4 inline-flex items-center gap-1 text-[14px] font-medium text-[var(--accent)]">
                      Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. CHOOSE YOUR STATE */}
        <section className="section-rhythm px-4 sm:px-6">
          <div className="mx-auto max-w-[1200px]">
            <h2 className="font-heading text-[36px] font-semibold tracking-[-0.015em] text-[var(--text)] sm:text-[42px]">
              Choose your state
            </h2>
            <p className="mt-2 max-w-[560px] text-[16px] text-[var(--muted)]">
              Each state shifts the dusk sky, terrain palette, and one accent.
              Maharashtra&apos;s Western Ghats 3D world is live first; the next
              three worlds follow after visual approval.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STATE_THEME_LIST.map((t) => {
                const active = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setThemeId(t.id)}
                    className={cn(
                      "dusk-glass rounded-[16px] p-5 text-left transition-colors cursor-pointer",
                      active
                        ? "border-[var(--accent)] ring-1 ring-[var(--accent)]"
                        : "hover:bg-[var(--surface-raised)]/80"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-[24px] font-semibold text-[var(--text)]">
                        {t.name}
                      </span>
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: t.cssVars["--accent"] }}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1.5 text-[14px] text-[var(--muted)]">
                      {t.tagline}
                    </p>
                    <p className="mt-3 text-[12px] font-medium text-[var(--accent)]">
                      {t.sceneReady ? (active ? "Active world" : "Switch to world") : "Palette preview"}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. HOW A FACT GETS CHECKED */}
        <section className="section-rhythm px-4 sm:px-6">
          <div className="mx-auto max-w-[1200px]">
            <h2 className="font-heading text-[36px] font-semibold tracking-[-0.015em] text-[var(--text)] sm:text-[42px]">
              How a fact gets checked
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="dusk-glass rounded-[16px] p-6 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium text-[var(--accent)] tabular-nums">
                        {item.step}
                      </span>
                      <Icon className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-[28px] font-semibold text-[var(--text)]">
                      {item.title}
                    </h3>
                    <p className="text-[15px] text-[var(--muted)]">
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. PUNE PLACES (real OSM + credited landmarks) */}
        <section className="section-rhythm px-4 sm:px-6">
          <div className="mx-auto max-w-[1200px]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-heading text-[36px] font-semibold tracking-[-0.015em] text-[var(--text)] sm:text-[42px]">
                  Pune places
                </h2>
                <p className="mt-2 text-[16px] text-[var(--muted)]">
                  Credited Wikimedia Commons landmarks and imported OpenStreetMap
                  records (ODbL).
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/explore">View all places</Link>
              </Button>
            </div>

            {/* Landmark Photo Cards */}
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              <figure className="dusk-glass overflow-hidden rounded-[16px]">
                <div className="relative h-[220px] w-full">
                  <Image
                    src="/images/aga-khan-palace.webp"
                    alt="Exterior facade and arches of Aga Khan Palace in Pune"
                    fill
                    sizes="(max-width: 768px) 100vw, 580px"
                    className="object-cover"
                    priority
                  />
                </div>
                <figcaption className="p-5">
                  <p className="font-heading text-[24px] font-semibold text-[var(--text)]">
                    Aga Khan Palace, Pune
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--muted)]">
                    Photo: Khushroo Cooper · CC BY-SA 2.0 ·{" "}
                    <Link href="/credits" className="text-[var(--accent)] underline">
                      Credits
                    </Link>
                  </p>
                </figcaption>
              </figure>

              <figure className="dusk-glass overflow-hidden rounded-[16px]">
                <div className="relative h-[220px] w-full">
                  <Image
                    src="/images/shaniwar-wada.webp"
                    alt="Entrance fortification walls of Shaniwar Wada in Pune"
                    fill
                    sizes="(max-width: 768px) 100vw, 580px"
                    className="object-cover"
                    loading="eager"
                  />
                </div>
                <figcaption className="p-5">
                  <p className="font-heading text-[24px] font-semibold text-[var(--text)]">
                    Shaniwar Wada, Pune
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--muted)]">
                    Photo: Pragya Sharan · CC BY-SA 4.0 ·{" "}
                    <Link href="/credits" className="text-[var(--accent)] underline">
                      Credits
                    </Link>
                  </p>
                </figcaption>
              </figure>
            </div>

            {/* Data Records Row */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {punePlaces.map((place) => (
                <article
                  key={place.id}
                  className="dusk-glass flex flex-col rounded-[16px] p-5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {place.is_demo ? <DemoBadge /> : null}
                    <StatusBadge status={place.overall_status} />
                  </div>
                  <h3 className="mt-3 font-heading text-[24px] font-semibold leading-snug text-[var(--text)]">
                    {place.name}
                  </h3>
                  <p className="mt-1 text-[14px] text-[var(--muted)]">
                    {place.address || place.city}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-[13px]">
                    <span className="text-[var(--muted)]">
                      {place.external_url ? (
                        <a
                          href={place.external_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline hover:text-[var(--text)]"
                        >
                          OSM source <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        formatShortDate(place.created_at)
                      )}
                    </span>
                    <Link
                      href={`/places/${place.id}`}
                      className="font-medium text-[var(--accent)] hover:underline"
                    >
                      Details
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. COMMON QUESTIONS (Accordion) */}
        <section className="section-rhythm px-4 sm:px-6">
          <div className="mx-auto max-w-[820px]">
            <h2 className="font-heading text-[36px] font-semibold tracking-[-0.015em] text-[var(--text)] sm:text-[42px]">
              Common questions
            </h2>
            <div className="mt-8 space-y-3">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="dusk-glass overflow-hidden rounded-[16px]"
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-[16px] font-medium text-[var(--text)] cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200",
                          open && "rotate-180"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {open ? (
                      <div className="border-t border-[var(--hairline)] px-5 py-4 text-[15px] text-[var(--muted)]">
                        {item.a}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. EMERGENCY BAND (112, 181, 1363, 139) */}
        <section className="section-rhythm px-4 sm:px-6">
          <div className="mx-auto max-w-[1200px] rounded-[16px] border border-[var(--emergency)]/45 bg-[rgba(192,57,43,0.14)] p-6 sm:p-8 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-[32px] font-semibold text-[var(--text)]">
                  Emergency helplines across India
                </h2>
                <p className="mt-1 text-[15px] text-[var(--text)]/85">
                  Tap any number to dial directly. No sign-in required.
                </p>
              </div>
              <Button asChild variant="danger">
                <Link href="/emergency">
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  Open SOS screen
                </Link>
              </Button>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {EMERGENCY_HELPLINES.map((line) => (
                <a
                  key={line.number}
                  href={`tel:${line.number}`}
                  className="flex min-h-[68px] items-center justify-between rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--bg)]/80 px-4 py-3 hover:bg-[var(--surface)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-[var(--text)]">
                      {line.label}
                    </p>
                    <p className="truncate text-[12px] text-[var(--muted)]">
                      {line.category}
                    </p>
                  </div>
                  <span className="shrink-0 pl-2 font-sans text-[22px] font-semibold text-[#F4EFE6] tabular-nums">
                    {line.number}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* 8. FOOTER */}
        <footer className="border-t border-[var(--hairline)] bg-[var(--bg)]/90 px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-[1200px] grid grid-cols-2 gap-8 md:grid-cols-4 text-[14px]">
            <div>
              <p className="font-heading text-[22px] font-semibold text-[var(--text)]">
                Travelerly
              </p>
              <p className="mt-2 text-[var(--muted)]">
                Source-backed travel facts for India. Not a booking site.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-medium text-[var(--text)]">Explore</p>
              <ul className="space-y-1.5 text-[var(--muted)]">
                <li><Link href="/explore" className="hover:text-[var(--text)]">Explore Pune</Link></li>
                <li><Link href="/accessibility" className="hover:text-[var(--text)]">Accessibility</Link></li>
                <li><Link href="/doctors" className="hover:text-[var(--text)]">Doctors</Link></li>
                <li><Link href="/wifi" className="hover:text-[var(--text)]">WiFi &amp; Charging</Link></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-medium text-[var(--text)]">Plan &amp; Safety</p>
              <ul className="space-y-1.5 text-[var(--muted)]">
                <li><Link href="/trips" className="hover:text-[var(--text)]">My Trips</Link></li>
                <li><Link href="/money/trip-cost" className="hover:text-[var(--text)]">Trip Cost</Link></li>
                <li><Link href="/safety" className="hover:text-[var(--text)]">Women &amp; Solo Safety</Link></li>
                <li><Link href="/language" className="hover:text-[var(--text)]">Offline Phrases</Link></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-medium text-[var(--text)]">Trust &amp; Legal</p>
              <ul className="space-y-1.5 text-[var(--muted)]">
                <li><Link href="/report" className="hover:text-[var(--text)]">Report a change</Link></li>
                <li><Link href="/privacy" className="hover:text-[var(--text)]">Privacy notice</Link></li>
                <li><Link href="/credits" className="hover:text-[var(--text)]">Credits &amp; licences</Link></li>
                <li><Link href="/emergency" className="hover:text-[var(--text)]">Emergency 112</Link></li>
              </ul>
            </div>
          </div>
          <div className="mx-auto mt-10 max-w-[1200px] border-t border-[var(--hairline)] pt-6 text-[13px] text-[var(--muted)]">
            Data © OpenStreetMap contributors (ODbL) · Maps by OpenFreeMap · Design audited with unslop (CC BY 4.0).
          </div>
        </footer>
      </div>
    </div>
  );
}
