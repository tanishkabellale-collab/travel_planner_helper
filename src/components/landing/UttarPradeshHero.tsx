import Image from "next/image";
import Link from "next/link";
import { StateSwitcherBar } from "@/components/landing/StateSwitcherBar";

interface UttarPradeshHeroProps {
  userEmail: string | null;
}

export function UttarPradeshHero({ userEmail }: UttarPradeshHeroProps) {
  return (
    <section
      aria-label="Uttar Pradesh heritage hero"
      className="relative overflow-hidden bg-[#2B211E] text-white"
    >
      <div className="absolute inset-0">
        <Image
          src="/images/uttar-pradesh/taj-mahal-agra.jpg"
          alt="Taj Mahal in Agra, Uttar Pradesh under soft daylight"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-80"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#2B211E]/95 via-[#2B211E]/72 to-[#8C2F39]/25"
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-between gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
        <div className="max-w-2xl space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C89B3C]/70 bg-[#2B211E]/90 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F2D59B]">
              UTTAR PRADESH · HERITAGE ARCHITECTURE · SACRED CIRCUITS
            </span>
            {userEmail ? (
              <span className="inline-flex items-center rounded-full border border-white/25 bg-black/30 px-3 py-1 font-mono text-[11px] text-white/95">
                Signed in · {userEmail}
              </span>
            ) : null}
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Explore Uttar Pradesh
            <span className="mt-2 block text-xl font-medium tracking-normal text-[#F2D59B] sm:text-2xl">
              Historic monuments, riverfronts, and timeless heritage routes.
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-amber-50 sm:text-lg">
            Plan trips across Agra, Varanasi, Lucknow, Ayodhya, and Prayagraj with verified public
            attractions, government hospitals, transport guides, and honest source labels.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/features/localpicks?state=uttar-pradesh"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#8C2F39] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#70232b]"
            >
              <span>Official Local Experiences</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/features/verified-care?state=uttar-pradesh"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/35 bg-black/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-black/40"
            >
              <span>Government Hospitals</span>
            </Link>
          </div>
        </div>

        <StateSwitcherBar
          activeState="uttar-pradesh"
          caption="Taj Mahal, Agra photography (Uttar Pradesh)"
        />
      </div>
    </section>
  );
}
