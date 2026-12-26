import Image from "next/image";
import Link from "next/link";
import { StateSwitcherBar } from "@/components/landing/StateSwitcherBar";

interface AssamHeroProps {
  userEmail: string | null;
}

export function AssamHero({ userEmail }: AssamHeroProps) {
  return (
    <section
      aria-label="Assam travel companion hero"
      className="relative overflow-hidden bg-[#0F3D3E] text-[#FAF7F0]"
    >
      {/* Brahmaputra river ferry & calm evening water visual with gentle environmental motion */}
      <div className="absolute inset-0">
        <Image
          src="/images/states/assam-brahmaputra-sunrise.jpg"
          alt="Country ferry gliding across calm Brahmaputra River waters at dusk near a forested river island"
          fill
          priority
          sizes="100vw"
          className="safar-hero-pan object-cover object-center opacity-90"
        />
        <Image
          src="/images/states/assam-brahmaputra-shimmer.gif"
          alt=""
          aria-hidden="true"
          width={420}
          height={110}
          unoptimized
          className="pointer-events-none absolute inset-x-0 bottom-8 h-36 w-full select-none object-cover opacity-55 mix-blend-screen motion-reduce:hidden"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0F3D3E]/92 via-[#0F3D3E]/62 to-[#0F3D3E]/15"
        />
        <div
          aria-hidden="true"
          className="safar-water-shimmer pointer-events-none absolute inset-x-0 bottom-10 h-32 bg-gradient-to-t from-[#4A7C89]/25 via-[#C8B07D]/10 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0F3D3E] to-transparent"
        />
      </div>

      {/* Subtle bamboo-leaf edge accent in upper-right empty space (purely decorative) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 180"
        fill="none"
        className="safar-bamboo-sway pointer-events-none absolute top-4 right-4 hidden h-40 w-40 select-none text-[#8FB99C] opacity-20 lg:block"
      >
        <path
          d="M170 8 C145 48 122 86 96 146"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M136 62 C110 52 94 58 84 72 C104 75 122 71 136 62 Z" fill="currentColor" />
        <path d="M150 38 C128 24 108 28 96 42 C118 46 136 44 150 38 Z" fill="currentColor" />
        <path d="M122 92 C142 86 158 92 168 104 C150 107 134 102 122 92 Z" fill="currentColor" />
      </svg>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-between gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
        <div className="max-w-2xl space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C8B07D]/60 bg-[#0B2D2E]/85 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F0]">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#C63A2E]" />
              <span>ASSAM · BRAHMAPUTRA · MAJULI</span>
            </span>
            {userEmail ? (
              <span className="inline-flex items-center rounded-full border border-white/25 bg-[#0F3D3E]/85 px-3 py-1 font-mono text-[11px] text-[#FAF7F0]">
                Signed in · {userEmail}
              </span>
            ) : null}
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-[#FAF7F0] sm:text-5xl lg:text-6xl">
            Explore Assam.
            <span className="mt-1 block text-[#DFC896]">
              Where the river tells a thousand stories.
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#FAF7F0] sm:text-lg">
            Your verified local travel companion for Brahmaputra river crossings, Majuli handloom
            traditions, tea gardens, wetland biodiversity, and essential help on the move.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="#what-do-you-need"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#C63A2E] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#a62c22]"
            >
              <span>Start My Journey</span>
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              href="#discover-state"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#C8B07D]/65 bg-[#0F3D3E]/80 px-6 py-3 text-sm font-semibold text-[#FAF7F0] transition-colors hover:border-[#FAF7F0] hover:bg-[#164E4F]"
            >
              <span>Explore Assam</span>
              <span aria-hidden="true">↓</span>
            </Link>
          </div>
        </div>

        <StateSwitcherBar
          activeState="assam"
          caption="Brahmaputra river crossing visual · Respects reduced motion"
        />
      </div>

      {/* Delicate Phulam Gamosa-inspired woven trim + Brahmaputra river-line wave divider into Soft Ivory */}
      <div aria-hidden="true" className="relative">
        <Image
          src="/images/states/assam-gamosa-weave.gif"
          alt=""
          aria-hidden="true"
          width={256}
          height={14}
          unoptimized
          className="block h-2.5 w-full select-none object-cover motion-reduce:hidden"
        />
        <div
          className="hidden h-2.5 w-full motion-reduce:block"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, #C63A2E 0px, #C63A2E 16px, #FAF7F0 16px, #FAF7F0 24px, #C8B07D 24px, #C8B07D 28px, #FAF7F0 28px, #FAF7F0 36px)",
          }}
        />
        <div className="relative overflow-hidden bg-[#0F3D3E]">
          <svg
            aria-hidden="true"
            viewBox="0 0 2880 44"
            preserveAspectRatio="none"
            className="safar-wave-drift pointer-events-none block h-8 w-[200%]"
          >
            <title>Flowing Brahmaputra river line</title>
            <path
              d="M0 18 C360 36 720 2 1080 20 C1260 28 1350 24 1440 18 C1800 36 2160 2 2520 20 C2700 28 2790 24 2880 18"
              fill="none"
              stroke="#4A7C89"
              strokeWidth="1.5"
              strokeOpacity="0.6"
            />
            <path
              d="M0 24 C360 40 720 8 1080 25 C1260 33 1350 29 1440 24 C1800 40 2160 8 2520 25 C2700 33 2790 29 2880 24"
              fill="none"
              stroke="#DFC896"
              strokeWidth="1"
              strokeOpacity="0.4"
            />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 40"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 block h-7 w-full"
          >
            <title>Organic river curve divider</title>
            <path
              d="M0 16 C320 42 740 -4 1120 22 C1270 32 1370 24 1440 12 L1440 40 L0 40 Z"
              fill="#FAF7F0"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
