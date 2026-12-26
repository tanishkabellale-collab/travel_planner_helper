import Image from "next/image";
import Link from "next/link";
import { StateSwitcherBar } from "@/components/landing/StateSwitcherBar";

interface MaharashtraHeroProps {
  userEmail: string | null;
}

export function MaharashtraHero({ userEmail }: MaharashtraHeroProps) {
  return (
    <section
      aria-label="Maharashtra travel companion hero"
      className="relative overflow-hidden bg-[#18211D] text-white"
    >
      <div className="absolute inset-0">
        <Image
          src="/images/states/maharashtra-sahyadri-sunrise.jpg"
          alt="Sahyadri stone hill fort above sunrise valley mist with saffron flags"
          fill
          priority
          sizes="100vw"
          className="safar-hero-pan object-cover object-center opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#18211D]/92 via-[#18211D]/65 to-[#18211D]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#18211D] to-transparent"
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-between gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
        <div className="max-w-2xl space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-full border border-[#E29A54]/50 bg-[#24352D]/90 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#E29A54]">
              MAHARASHTRA · SAHYADRI · YOUR JOURNEY STARTS HERE
            </span>
            {userEmail ? (
              <span className="inline-flex items-center rounded-full border border-white/20 bg-[#18211D]/80 px-3 py-1 font-mono text-[11px] text-[#F7F2E9]">
                Signed in · {userEmail}
              </span>
            ) : null}
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Explore Maharashtra.
            <span className="mt-1 block text-[#E29A54]">Travel with trust.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#F7F2E9] sm:text-lg">
            Your verified local travel companion for discovering forts, food, experiences, stays and
            essential help — wherever your journey takes you.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="#what-do-you-need"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#E29A54] px-6 py-3 text-sm font-bold text-[#18211D] transition-colors hover:bg-[#d68c44]"
            >
              <span>Start My Journey</span>
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              href="#discover-state"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#F7F2E9]/45 bg-[#18211D]/70 px-6 py-3 text-sm font-semibold text-[#F7F2E9] transition-colors hover:border-[#E29A54] hover:bg-[#24352D]"
            >
              <span>Explore Maharashtra</span>
              <span aria-hidden="true">↓</span>
            </Link>
          </div>
        </div>

        <StateSwitcherBar
          activeState="maharashtra"
          caption="Sahyadri hill-fort sunrise visual (illustrative preview)"
        />
      </div>
    </section>
  );
}
