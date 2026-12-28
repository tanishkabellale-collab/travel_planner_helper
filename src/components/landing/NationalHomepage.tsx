"use client";

import Image from "next/image";
import Link from "next/link";
import { useSafarState } from "@/components/state/StateContext";
import { Badge } from "@/components/ui/Badge";
import { CATALOG_FEATURES, type CatalogFeatureItem } from "@/lib/navigation";
import {
  DISCOVER_ASSAM_ITEMS,
  DISCOVER_MAHARASHTRA_ITEMS,
  STATE_THEMES,
  type StateThemeConfig,
  type SupportedStateId,
} from "@/lib/state-theme";

/**
 * Only verified, state-authentic photography is mapped here.
 * States without approved imagery use an intentional editorial palette card
 * (never unrelated Maharashtra photos or fabricated visuals) so approved assets
 * can be dropped in later with a single line change.
 */
const VERIFIED_STATE_IMAGES: Partial<Record<SupportedStateId, { src: string; alt: string }>> = {
  maharashtra: {
    src: "/images/states/maharashtra-sahyadri-sunrise.jpg",
    alt: "Sahyadri stone fort citadel rising above sunlit mountain mist in Maharashtra",
  },
  assam: {
    src: "/images/states/assam-brahmaputra-sunrise.jpg",
    alt: "Calm sunrise reflection over the Brahmaputra river in Assam",
  },
  kerala: {
    src: "/images/kerala/alappuzha-houseboat.jpg",
    alt: "Traditional houseboat gliding across the calm backwaters of Alappuzha, Kerala",
  },
  "uttar-pradesh": {
    src: "/images/uttar-pradesh/taj-mahal-agra.jpg",
    alt: "Taj Mahal in Agra, Uttar Pradesh under soft daylight",
  },
};

const STATE_MONOGRAM: Record<SupportedStateId, string> = {
  maharashtra: "MH",
  assam: "AS",
  "uttar-pradesh": "UP",
  rajasthan: "RJ",
  "himachal-pradesh": "HP",
  kerala: "KL",
};

interface DiscoveryGroup {
  id: string;
  title: string;
  description: string;
  featureNumbers: readonly number[];
}

const DISCOVERY_GROUPS: readonly DiscoveryGroup[] = [
  {
    id: "explore-discover",
    title: "Explore & Discover",
    description: "Local experiences, food clarity, trust signals, and seasonal crowd awareness.",
    featureNumbers: [6, 5, 11, 13],
  },
  {
    id: "travel-essentials",
    title: "Travel Essentials",
    description: "Visas, flight disruption rights, currency fees, and honest cost planning.",
    featureNumbers: [14, 15, 12, 7, 8],
  },
  {
    id: "safety-assistance",
    title: "Safety & Assistance",
    description: "Emergency helplines, verified healthcare directories, insurance, and support.",
    featureNumbers: [2, 4, 17, 18, 20],
  },
  {
    id: "smart-travel",
    title: "Smart Travel",
    description: "Connectivity, charging points, phrasebooks, accessibility, and local transit.",
    featureNumbers: [1, 3, 9, 10, 16, 19],
  },
] as const;

const WHY_SAFAR_PILLARS = [
  {
    title: "Six-State Travel Assistance",
    body: "Structured for Maharashtra, Assam, Uttar Pradesh, Rajasthan, Himachal Pradesh, and Kerala with persistent region switching.",
  },
  {
    title: "Honest Source Provenance",
    body: "Official government and institutional sources are clearly separated from sample demo records and unverified items.",
  },
  {
    title: "Safety & Practical Support",
    body: "Persistent Help Now access, emergency helplines, healthcare directories, and flight disruption rights in one place.",
  },
  {
    title: "Smart Offline-Ready Tools",
    body: "Menu Lens with consent-gated OCR, starter travel phrasebook, power maps, and connectivity directories built for real trips.",
  },
] as const;

const INSPIRATION_ITEMS = [
  ...DISCOVER_MAHARASHTRA_ITEMS.slice(0, 2).map((item) => ({ ...item, stateLabel: "Maharashtra" })),
  ...DISCOVER_ASSAM_ITEMS.slice(0, 2).map((item) => ({ ...item, stateLabel: "Assam" })),
];

function StateCard({ state }: { state: StateThemeConfig }) {
  const { setSelectedState } = useSafarState();
  const verifiedImg = VERIFIED_STATE_IMAGES[state.id];

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#DFD8CA] bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C65D21]/50 hover:shadow-md">
      <div className="relative h-48 w-full overflow-hidden">
        {verifiedImg ? (
          <>
            <Image
              src={verifiedImg.src}
              alt={verifiedImg.alt}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
            />
          </>
        ) : (
          <div
            className="flex h-full w-full flex-col justify-between p-5 text-white"
            style={{
              background: `linear-gradient(135deg, ${state.forestHex} 0%, ${state.accentHex} 140%)`,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center rounded-full border border-white/30 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white/95">
                Official Data Ready
              </span>
              <span
                aria-hidden="true"
                className="font-mono text-xs font-bold tracking-widest text-white/60"
              >
                {STATE_MONOGRAM[state.id]}
              </span>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-white/80">
                Dedicated photography coming soon
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-white">{state.name}</p>
            </div>
          </div>
        )}

        {verifiedImg ? (
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-white">
            <h3 className="text-xl font-bold tracking-tight">{state.name}</h3>
            <Badge variant="success">Full UI</Badge>
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-1.5">
          {!verifiedImg ? (
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-[#18211D]">{state.name}</h3>
              <Badge variant="muted">Scaffolded UI</Badge>
            </div>
          ) : null}
          <p className="text-sm leading-relaxed text-[#524D45]">{state.heritageSummary}</p>
        </div>

        <Link
          href={`/?state=${state.id}`}
          onClick={() => setSelectedState(state.id)}
          className="inline-flex min-h-[42px] items-center justify-between rounded-xl border border-[#18211D]/15 bg-[#F8F5EE] px-4 py-2 text-sm font-semibold text-[#18211D] transition-colors hover:border-[#C65D21] hover:bg-[#18211D] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C65D21]"
        >
          <span>Explore {state.name}</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

export function NationalHomepage() {
  const { setSelectedState } = useSafarState();
  const featureByNumber = new Map<number, CatalogFeatureItem>(
    CATALOG_FEATURES.map((f) => [f.number, f]),
  );

  const orderedStates = [
    "maharashtra",
    "assam",
    "uttar-pradesh",
    "rajasthan",
    "himachal-pradesh",
    "kerala",
  ]
    .map((id) => STATE_THEMES.find((s) => s.id === id))
    .filter((s): s is StateThemeConfig => Boolean(s));

  return (
    <div className="bg-[#FAF7F2] text-[#18211D]">
      {/* A. National Hero */}
      <section
        aria-label="SAFAR GO National Hero"
        className="relative overflow-hidden bg-[#141E24] text-white"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(198,93,33,0.22),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(23,63,53,0.35),transparent_55%)]"
        />
        <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:py-28">
          <div className="max-w-3xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E29A54]/45 bg-white/5 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F2D59B]">
              India · Six Supported States · Verified Travel Companion
            </span>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your journey. Your India.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Plan smarter, travel safer, and explore locally across India. Choose your destination
              state for tailored local discovery, official directories, safety helplines, and smart
              travel tools — all in one trustworthy companion.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="#explore-india"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#C65D21] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-black/25 transition-colors hover:bg-[#A94612] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Explore Destinations</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="#feature-discovery"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Browse All 20 Features</span>
              </Link>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-white/15 pt-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              Jump directly to a destination state
            </p>
            <div className="flex flex-wrap gap-2">
              {orderedStates.map((state) => (
                <Link
                  key={state.id}
                  href={`/?state=${state.id}`}
                  onClick={() => setSelectedState(state.id)}
                  className="inline-flex min-h-[34px] items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3.5 py-1 text-xs font-semibold text-white transition-colors hover:border-[#E29A54] hover:bg-white/15"
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: state.accentHex }}
                  />
                  <span>{state.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* B. Explore India (All 6 states equally) */}
      <section
        id="explore-india"
        aria-label="Explore India by state"
        className="mx-auto w-full max-w-7xl space-y-8 px-4 py-16 sm:px-6 lg:py-20"
      >
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#A94612]">
            Explore India
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-[#18211D] sm:text-4xl">
            Choose your destination state
          </h2>
          <p className="text-sm leading-relaxed text-[#524D45] sm:text-base">
            Your selection is remembered across navigation, refresh, and sign-in — and you can
            switch states anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {orderedStates.map((state) => (
            <StateCard key={state.id} state={state} />
          ))}
        </div>
      </section>

      {/* C. Feature Discovery (All 20 features in 4 categories, zero duplicates) */}
      <section
        id="feature-discovery"
        aria-label="Feature discovery"
        className="border-y border-[#E5DEC9] bg-white py-16 lg:py-20"
      >
        <div className="mx-auto w-full max-w-7xl space-y-10 px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#A94612]">
                Feature Discovery
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#18211D] sm:text-4xl">
                Every tool you need for the journey
              </h2>
              <p className="text-sm text-[#524D45] sm:text-base">
                16 features are live today and 4 are on the roadmap as Coming Soon previews.
              </p>
            </div>
            <div className="flex gap-2">
              <Badge variant="success">16 Live</Badge>
              <Badge variant="muted">4 Coming Soon</Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {DISCOVERY_GROUPS.map((group) => {
              const items = group.featureNumbers
                .map((num) => featureByNumber.get(num))
                .filter((item): item is CatalogFeatureItem => Boolean(item));

              return (
                <div
                  key={group.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#DFD8CA] bg-[#FAF7F2] p-5 sm:p-6"
                >
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-[#18211D]">{group.title}</h3>
                    <p className="text-xs leading-relaxed text-[#524D45]">{group.description}</p>
                  </div>

                  <ul className="space-y-2.5">
                    {items.map((feature) => (
                      <li key={feature.number}>
                        <Link
                          href={feature.href}
                          className="flex items-start justify-between gap-3 rounded-xl border border-[#E5DEC9] bg-white p-3.5 transition-colors hover:border-[#C65D21]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C65D21]"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-semibold text-[#18211D]">{feature.title}</p>
                            <p className="line-clamp-2 text-xs text-[#5A554C]">
                              {feature.description}
                            </p>
                          </div>
                          <div className="shrink-0 pt-0.5">
                            {feature.isAvailable ? (
                              <Badge variant="success">Live</Badge>
                            ) : (
                              <Badge variant="muted">Coming Soon</Badge>
                            )}
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* D. Why SAFAR GO */}
      <section
        aria-label="Why SAFAR GO"
        className="mx-auto w-full max-w-7xl space-y-8 px-4 py-16 sm:px-6 lg:py-20"
      >
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#A94612]">
            Why SAFAR GO
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-[#18211D] sm:text-4xl">
            Built for clarity, trust, and real-world travel
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_SAFAR_PILLARS.map((pillar) => (
            <div
              key={pillar.title}
              className="space-y-2 rounded-2xl border border-[#DFD8CA] bg-white p-5"
            >
              <h3 className="text-base font-bold text-[#18211D]">{pillar.title}</h3>
              <p className="text-sm leading-relaxed text-[#524D45]">{pillar.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* E. Travel Inspiration (Existing verified highlights only) */}
      <section
        aria-label="Travel inspiration"
        className="border-t border-[#E5DEC9] bg-[#141E24] py-16 text-white lg:py-20"
      >
        <div className="mx-auto w-full max-w-7xl space-y-8 px-4 sm:px-6">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F2D59B]">
              Travel Inspiration
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Featured regional guides
            </h2>
            <p className="text-sm text-slate-300 sm:text-base">
              Drawn strictly from existing Maharashtra and Assam destination guides with explicit
              data-provenance labels.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {INSPIRATION_ITEMS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-white/5 transition-colors hover:border-[#E29A54]"
              >
                {item.imageSrc ? (
                  <div className="relative h-40 w-full overflow-hidden">
                    <Image
                      src={item.imageSrc}
                      alt={item.imageAlt ?? item.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#F2D59B]">
                      {item.stateLabel} · {item.category}
                    </p>
                    <h3 className="text-sm font-bold text-white">{item.title}</h3>
                    <p className="line-clamp-2 text-xs text-slate-300">{item.summary}</p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">{item.trustLevel}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
