import Image from "next/image";
import Link from "next/link";
import { StateSwitcherBar } from "@/components/landing/StateSwitcherBar";

interface KeralaHeroProps {
  userEmail: string | null;
}

export function KeralaHero({ userEmail }: KeralaHeroProps) {
  return (
    <section
      aria-label="Kerala backwaters hero"
      className="relative overflow-hidden bg-[#143326] text-white"
    >
      <div className="absolute inset-0">
        <Image
          src="/images/kerala/alappuzha-houseboat.jpg"
          alt="Traditional houseboat gliding across the calm backwaters of Alappuzha, Kerala"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-80"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#143326]/95 via-[#143326]/70 to-[#143326]/25"
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-between gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
        <div className="max-w-2xl space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C49A3A]/70 bg-[#143326]/90 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F2D59B]">
              KERALA · BACKWATERS · COASTAL HERITAGE
            </span>
            {userEmail ? (
              <span className="inline-flex items-center rounded-full border border-white/25 bg-black/30 px-3 py-1 font-mono text-[11px] text-white/95">
                Signed in · {userEmail}
              </span>
            ) : null}
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Explore Kerala
            <span className="mt-2 block text-xl font-medium tracking-normal text-[#F2D59B] sm:text-2xl">
              Backwaters, coastal towns, and spice hills — travelled clearly.
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-emerald-50 sm:text-lg">
            Browse verified Kerala attractions, government hospitals, official EV networks, cuisine
            sources, accessibility criteria, and local transport routes in one companion.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/features/localpicks?state=kerala"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#C49A3A] px-6 py-3 text-sm font-semibold text-[#143326] transition-colors hover:bg-[#d4ab4c]"
            >
              <span>Official Local Experiences</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/features/verified-care?state=kerala"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/35 bg-black/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-black/40"
            >
              <span>Government Hospitals</span>
            </Link>
          </div>
        </div>

        <StateSwitcherBar
          activeState="kerala"
          caption="Alappuzha backwaters photography (Kerala)"
        />
      </div>
    </section>
  );
}
