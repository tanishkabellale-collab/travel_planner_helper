"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { animate, onScroll, svg } from "animejs";
import {
  ArrowRight,
  Compass,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  Utensils,
  PhoneCall,
  CalendarDays,
  Palette,
} from "lucide-react";
import { STATE_THEME_LIST } from "@/themes";
import { useTravelerlyTheme } from "@/components/theme-provider";
import { StateThemeArt } from "@/components/state-theme-art";
import { MotionReveal } from "@/components/motion-card";
import { Button } from "@/components/ui/button";

const JOURNEY_STOPS = [
  {
    id: "choose-state",
    heading: "Choose a state",
    line1: "Switch between Rajasthan, Maharashtra, Kerala, and Himachal palettes.",
    line2: "Layout stays identical — only colours and original background art change.",
    ctaLabel: "Try themes below",
    href: "#state-themes",
    icon: Palette,
  },
  {
    id: "plan",
    heading: "Plan with real facts",
    line1: "Check accessibility, doctors, WiFi, and charging before leaving home.",
    line2: "Every fact displays its source, last checked date, and trust status.",
    ctaLabel: "Explore Pune",
    href: "/explore",
    icon: CalendarDays,
  },
  {
    id: "travel",
    heading: "Travel clearly",
    line1: "Read step-free entry, ramps, door width, and transit tips in one place.",
    line2: "Unknown stays unknown — no green tick without verification.",
    ctaLabel: "Accessibility Explorer",
    href: "/accessibility",
    icon: Compass,
  },
  {
    id: "eat",
    heading: "Eat & ask locally",
    line1: "Decode regional menus, dietary notes, and allergens before ordering.",
    line2: "Carry offline phrase cards built to show clearly to any local.",
    ctaLabel: "Menu & phrases",
    href: "/food/menu",
    icon: Utensils,
  },
  {
    id: "stay-safe",
    heading: "Stay safe",
    line1: "Find verified doctors, women-safety checklists, and trusted contacts.",
    line2: "Your location never leaves your device unless you choose to share it.",
    ctaLabel: "Safety & doctors",
    href: "/safety",
    icon: ShieldCheck,
  },
  {
    id: "get-help",
    heading: "Get help immediately",
    line1: "Tap to dial 112, Women 181, Tourist 1363, or Railway 139 anytime.",
    line2: "No login, no map, and no animation on the emergency screen.",
    ctaLabel: "Open Emergency SOS",
    href: "/emergency",
    icon: PhoneCall,
  },
] as const;

export function HomeJourneyClient() {
  const {
    themeId,
    theme,
    setThemeId,
    animationsEnabled,
    setAnimationsEnabled,
    reducedMotion,
    shouldAnimate,
  } = useTravelerlyTheme();

  const journeyRef = useRef<HTMLDivElement | null>(null);
  const routePathRef = useRef<SVGPathElement | null>(null);
  const vehicleRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const container = journeyRef.current;
    const pathEl = routePathRef.current;
    const vehicleEl = vehicleRef.current;
    if (!container || !pathEl || !vehicleEl) return;

    if (!shouldAnimate) {
      // Final still state when reduced motion or animation-off switch is active.
      pathEl.style.strokeDashoffset = "0";
      return;
    }

    // Anime.js v4 named imports: svg.createDrawable + svg.createMotionPath synced with onScroll
    const drawables = svg.createDrawable(pathEl);
    const motionPath = svg.createMotionPath(pathEl);

    const scrollObsDraw = onScroll({
      target: container,
      enter: "top 80%",
      leave: "bottom 75%",
      sync: 0.4,
    });

    const scrollObsVehicle = onScroll({
      target: container,
      enter: "top 80%",
      leave: "bottom 75%",
      sync: 0.4,
    });

    const drawAnim = animate(drawables, {
      draw: ["0 0", "0 1"],
      ease: "linear",
      autoplay: scrollObsDraw,
    });

    const vehicleAnim = animate(vehicleEl, {
      ...motionPath,
      ease: "linear",
      autoplay: scrollObsVehicle,
    });

    return () => {
      drawAnim.revert();
      vehicleAnim.revert();
      scrollObsDraw.revert();
      scrollObsVehicle.revert();
    };
  }, [shouldAnimate]);

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-6 lg:px-8 lg:py-8 space-y-8">
      {/* Hero Banner with State Theme SVG Art strictly behind empty lower area */}
      <section className="gold-ornament-border overflow-hidden rounded-[16px] bg-[var(--card)] transition-colors duration-400">
        <div className="p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--cream)] px-3 py-1 text-[13px] font-semibold text-[var(--maroon)]">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Launch city: Pune · Theme: {theme.name}
            </p>
            <button
              type="button"
              onClick={() => setAnimationsEnabled(!animationsEnabled)}
              disabled={reducedMotion}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--cream)] px-4 py-1.5 text-[14px] font-semibold text-[var(--ink)] hover:bg-[#EFE0BF] disabled:opacity-60 cursor-pointer"
            >
              {animationsEnabled && !reducedMotion ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  Animations: On
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  {reducedMotion ? "Reduced motion" : "Animations: Off"}
                </>
              )}
            </button>
          </div>

          <h1 className="mt-4 max-w-[720px] font-heading text-[38px] font-bold leading-[1.08] text-[var(--maroon)] sm:text-[50px]">
            Travel India with facts you can actually trust.
          </h1>
          <p className="mt-3 max-w-[660px] text-[17px] leading-relaxed text-[var(--ink-muted)]">
            Verified, local travel information so travellers know where they stay,
            eat, pay, heal, and move. Scroll down to follow the route across India.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="primary" size="lg">
              <Link href="/explore">
                <Compass className="h-5 w-5" aria-hidden="true" />
                Explore Pune
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="maroon" size="lg">
              <Link href="/emergency">
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
                Emergency (112)
              </Link>
            </Button>
          </div>
        </div>

        {/* Dedicated empty stage for original state SVG artwork — never behind text */}
        <div className="border-t border-[var(--border-subtle)] bg-[var(--cream)]/60">
          <StateThemeArt className="block h-[140px] w-full sm:h-[180px]" />
        </div>
      </section>

      {/* State Theme Picker */}
      <section
        id="state-themes"
        aria-labelledby="themes-heading"
        className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 sm:p-6"
      >
        <h2
          id="themes-heading"
          className="font-heading text-[28px] font-bold text-[var(--maroon)]"
        >
          Choose a state theme
        </h2>
        <p className="mt-1 text-[15px] text-[var(--ink-muted)]">
          Colours and artwork shift smoothly (400ms). Layout never changes.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STATE_THEME_LIST.map((t) => {
            const active = t.id === themeId;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => setThemeId(t.id)}
                className={`min-h-[76px] rounded-[12px] border p-3 text-left transition-colors duration-150 cursor-pointer ${
                  active
                    ? "border-[var(--maroon)] bg-[var(--amber)]/45 ring-2 ring-[var(--gold)]"
                    : "border-[var(--border)] bg-[var(--cream)] hover:bg-[#EFE0BF]/60"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: t.cssVars["--maroon"] }}
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-[var(--ink)]">{t.name}</span>
                </div>
                <p className="mt-1 text-[12px] text-[var(--ink-muted)]">
                  {t.animationLabel}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Six-Stop Scroll Journey with Anime.js v4 SVG Route & Moving Vehicle */}
      <section aria-labelledby="journey-heading" className="relative">
        <div className="mb-4">
          <h2
            id="journey-heading"
            className="font-heading text-[32px] font-bold text-[var(--maroon)]"
          >
            Six stops to travel with confidence
          </h2>
          <p className="text-[16px] text-[var(--ink-muted)]">
            Scroll naturally — we never lock or hijack your screen.
          </p>
        </div>

        <div ref={journeyRef} className="relative grid grid-cols-1 gap-6 md:grid-cols-[88px_1fr]">
          {/* Animated SVG Route Track (desktop/tablet left gutter) */}
          <div className="pointer-events-none hidden md:block relative">
            <svg
              viewBox="0 0 88 920"
              fill="none"
              className="sticky top-[80px] h-[680px] w-[88px]"
              aria-hidden="true"
            >
              {/* Faint dashed track */}
              <path
                d="M44 20 C72 110, 16 200, 44 290 C72 380, 16 470, 44 560 C72 650, 16 740, 44 890"
                stroke="#DDC08A"
                strokeWidth="3"
                strokeDasharray="6 8"
              />
              {/* Drawn gold/maroon route synced to scroll */}
              <path
                ref={routePathRef}
                d="M44 20 C72 110, 16 200, 44 290 C72 380, 16 470, 44 560 C72 650, 16 740, 44 890"
                stroke="var(--maroon)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Vehicle moving along route */}
              <g ref={vehicleRef} transform={shouldAnimate ? undefined : "translate(44, 890)"}>
                <circle r="14" fill="var(--gold)" stroke="var(--maroon)" strokeWidth="2.5" />
                <polygon points="0,-7 6,5 0,2 -6,5" fill="var(--maroon)" />
              </g>
            </svg>
          </div>

          {/* 6 Stops: One heading, two lines, one button each */}
          <div className="space-y-6">
            {JOURNEY_STOPS.map((stop, idx) => {
              const Icon = stop.icon;
              return (
                <MotionReveal key={stop.id} index={idx}>
                  <article className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="max-w-[620px]">
                        <p className="inline-flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-[var(--ink-muted)]">
                          <Icon className="h-4 w-4 text-[var(--maroon)]" aria-hidden="true" />
                          Stop {idx + 1} of 6
                        </p>
                        <h3 className="mt-1 font-heading text-[30px] font-bold text-[var(--maroon)]">
                          {stop.heading}
                        </h3>
                        <p className="mt-2 text-[16px] text-[var(--ink)]">
                          {stop.line1}
                        </p>
                        <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
                          {stop.line2}
                        </p>
                      </div>
                      <Button asChild variant={stop.id === "get-help" ? "maroon" : "primary"} className="shrink-0 self-center">
                        <Link href={stop.href}>{stop.ctaLabel}</Link>
                      </Button>
                    </div>
                  </article>
                </MotionReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Credited Wikimedia Commons Landmarks (Pune) */}
      <section aria-labelledby="landmarks-heading">
        <h2
          id="landmarks-heading"
          className="font-heading text-[30px] font-bold text-[var(--maroon)]"
        >
          Pune heritage landmarks
        </h2>
        <p className="mt-1 text-[15px] text-[var(--ink-muted)]">
          Verified Wikimedia Commons photography with author & licence credits (see{" "}
          <Link href="/credits" className="underline text-[var(--maroon)]">
            Credits &amp; licences
          </Link>
          ).
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <figure className="gold-ornament-border overflow-hidden rounded-[16px] bg-[var(--card)]">
            <div className="relative h-[220px] w-full">
              <Image
                src="/images/aga-khan-palace.webp"
                alt="Exterior facade and arches of Aga Khan Palace in Pune"
                fill
                sizes="(max-width: 768px) 100vw, 560px"
                className="object-cover"
                priority
              />
            </div>
            <figcaption className="p-4 text-[14px] text-[var(--ink-muted)]">
              <strong className="block font-heading text-[22px] text-[var(--maroon)]">
                Aga Khan Palace, Pune
              </strong>
              Photo: Khushroo Cooper · CC BY-SA 2.0 · Wikimedia Commons
            </figcaption>
          </figure>

          <figure className="gold-ornament-border overflow-hidden rounded-[16px] bg-[var(--card)]">
            <div className="relative h-[220px] w-full">
              <Image
                src="/images/shaniwar-wada.webp"
                alt="Entrance fortification walls of Shaniwar Wada in Pune"
                fill
                sizes="(max-width: 768px) 100vw, 560px"
                className="object-cover"
              />
            </div>
            <figcaption className="p-4 text-[14px] text-[var(--ink-muted)]">
              <strong className="block font-heading text-[22px] text-[var(--maroon)]">
                Shaniwar Wada, Pune
              </strong>
              Photo: Pragya Sharan · CC BY-SA 4.0 · Wikimedia Commons
            </figcaption>
          </figure>
        </div>
      </section>
    </div>
  );
}
