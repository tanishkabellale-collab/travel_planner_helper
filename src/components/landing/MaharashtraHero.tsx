import Image from "next/image";
import Link from "next/link";
import { StateSwitcherBar } from "@/components/landing/StateSwitcherBar";

interface MaharashtraHeroProps {
  userEmail: string | null;
}

export function MaharashtraHero({ userEmail }: MaharashtraHeroProps) {
  return (
    <section
      aria-label="Maharashtra fort heritage hero"
      className="relative overflow-hidden bg-[#173F35] text-white"
    >
      <div className="absolute inset-0">
        <Image
          src="/images/states/maharashtra-sahyadri-sunrise.jpg"
          alt="Sahyadri stone fort citadel rising above sunlit mountain mist with saffron flags"
          fill
          priority
          sizes="100vw"
          className="safar-hero-pan object-cover object-center opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#173F35]/95 via-[#173F35]/72 to-[#292722]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#173F35] via-[#173F35]/65 to-transparent"
        />
      </div>

      {/* Subtle architectural stone-arch and Warli hairline frame */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 28"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 top-0 h-5 w-full opacity-45"
      >
        <pattern id="mh-hero-warli" width="36" height="28" patternUnits="userSpaceOnUse">
          <path
            d="M0 14 L9 4 L18 14 L9 24 Z M18 14 L27 4 L36 14 L27 24 Z"
            fill="none"
            stroke="#B58A45"
            strokeWidth="1"
          />
        </pattern>
        <rect width="1440" height="28" fill="url(#mh-hero-warli)" />
      </svg>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-between gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
        <div className="safar-fade-up max-w-2xl space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#B58A45]/70 bg-[#173F35]/90 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F2D59B]">
              MAHARASHTRA · SAHYADRI FORT HERITAGE
            </span>
            {userEmail ? (
              <span className="inline-flex items-center rounded-full border border-white/25 bg-[#292722]/75 px-3 py-1 font-mono text-[11px] text-[#F8F1E3]">
                Signed in · {userEmail}
              </span>
            ) : null}
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Explore Maharashtra
            <span className="mt-2 block text-xl font-medium tracking-normal text-[#F2D59B] sm:text-2xl">
              Where forts, heritage and the Sahyadris meet.
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#F8F1E3] sm:text-lg">
            Plan fort trails across the Western Ghats alongside verified local discovery,
            connectivity coverage, power stops, healthcare directories, and regional food clarity.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="#discover-state"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#C65D21] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-black/25 transition-colors hover:bg-[#A94612] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8F1E3] focus-visible:ring-offset-2 focus-visible:ring-offset-[#173F35]"
            >
              <span>Explore Maharashtra</span>
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              href="#what-do-you-need"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#B58A45]/75 bg-[#173F35]/80 px-6 py-3 text-sm font-semibold text-[#F8F1E3] transition-colors hover:border-[#F8F1E3] hover:bg-[#123129] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8F1E3] focus-visible:ring-offset-2 focus-visible:ring-offset-[#173F35]"
            >
              <span>Plan Your Trip</span>
              <span aria-hidden="true">↓</span>
            </Link>
          </div>
        </div>

        <StateSwitcherBar
          activeState="maharashtra"
          caption="Sahyadri hill-fort sunrise backdrop (illustrative hero)"
        />
      </div>
    </section>
  );
}
