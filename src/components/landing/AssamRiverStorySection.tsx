"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ASSAM_RIVER_STORIES } from "@/lib/state-theme";

export function AssamRiverStorySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="assam-river-stories"
      ref={sectionRef}
      aria-labelledby="assam-river-stories-heading"
      className="relative overflow-hidden bg-[#0F3D3E] py-14 text-[#FAF7F0] sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-[#C8B07D]/35 bg-[#164E4F]">
          {/* Subtle Assamese Phulam Gamosa-inspired top woven border */}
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
            aria-hidden="true"
            className="hidden h-2.5 w-full motion-reduce:block"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, #C63A2E 0px, #C63A2E 18px, #FAF7F0 18px, #FAF7F0 26px, #C8B07D 26px, #C8B07D 32px, #FAF7F0 32px, #FAF7F0 40px)",
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Editorial Brahmaputra River & Weaving panel */}
            <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#0F3D3E] p-6 lg:col-span-5">
              <Image
                src="/images/states/assam-brahmaputra-sunrise.jpg"
                alt="Wooden ferry boat crossing golden Brahmaputra river waters toward an island"
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover object-bottom opacity-85"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0F3D3E] via-[#0F3D3E]/45 to-[#0F3D3E]/20 lg:bg-gradient-to-r lg:from-transparent lg:to-[#164E4F]"
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 600 28"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-6 w-full opacity-45"
              >
                <path
                  d="M0 14 C150 26 300 4 450 16 C520 22 560 18 600 12"
                  fill="none"
                  stroke="#DFC896"
                  strokeWidth="1.25"
                />
              </svg>

              <div className="relative z-10 flex h-full flex-col justify-between gap-16">
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#C8B07D]/60 bg-[#0F3D3E]/90 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#FAF7F0]">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#C63A2E]" />
                  <span>BRAHMAPUTRA · MAJULI</span>
                </span>

                <div className="rounded-xl border border-[#C8B07D]/30 bg-[#0F3D3E]/85 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#DFC896]">
                    Woven Textile &amp; River Craft
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#FAF7F0]">
                    Assam&apos;s geography moves at the pace of seasonal river water, handloom
                    shuttles, and monsoon floodplains—never static tourist checklists.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative space-y-6 p-6 sm:p-8 lg:col-span-7 lg:p-10">
              <Image
                src="/images/states/assam-tea-leaves.gif"
                alt=""
                aria-hidden="true"
                width={76}
                height={64}
                unoptimized
                loading="lazy"
                className="pointer-events-none absolute right-5 bottom-4 hidden h-16 w-[76px] select-none object-contain opacity-20 xl:block motion-reduce:hidden"
              />
              <div className="space-y-2">
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#DFC896]">
                  RIVER ISLANDS · LOOMS · BIODIVERSITY
                </p>
                <h2
                  id="assam-river-stories-heading"
                  className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
                >
                  Where the river tells a thousand stories.
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-[#FAF7F0]">
                  Plan around real ferry currents, verified weaving cooperatives, and seasonal
                  wetland advisories instead of generic itineraries.
                </p>
              </div>

              <div
                className={[
                  "grid grid-cols-1 gap-3 sm:grid-cols-2 transition-all duration-500 motion-reduce:translate-y-0 motion-reduce:opacity-100",
                  isVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
                ].join(" ")}
              >
                {ASSAM_RIVER_STORIES.map((story) => (
                  <article
                    key={story.id}
                    className="rounded-xl border border-[#C8B07D]/25 bg-[#0F3D3E]/85 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-white">{story.name}</h3>
                      <span className="shrink-0 font-mono text-[11px] text-[#DFC896]">
                        {story.region}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#FAF7F0]">{story.tradition}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[#D7E3E3]">
                      {story.verifiedOverview}
                    </p>
                    <p className="mt-2 border-t border-white/10 pt-2 font-mono text-[11px] text-[#DFC896]">
                      Note: {story.visitorNote}
                    </p>
                  </article>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/features/menulens"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#C63A2E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#a62c22]"
                >
                  <span>Explore Menu Lens</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/connectivity"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#C8B07D]/55 bg-[#0F3D3E]/70 px-5 py-2 text-sm font-semibold text-[#FAF7F0] transition-colors hover:border-[#FAF7F0]"
                >
                  <span>Check Connectivity &amp; Offline Tips</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
