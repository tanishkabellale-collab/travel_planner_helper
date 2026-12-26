"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SAHYADRI_FORTS } from "@/lib/state-theme";

export function SahyadriFortsSection() {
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
      id="sahyadri-forts"
      ref={sectionRef}
      aria-labelledby="sahyadri-forts-heading"
      className="relative overflow-hidden bg-[#18211D] py-14 text-white sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#24352D]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="relative min-h-[240px] lg:col-span-5 lg:min-h-full">
              <Image
                src="/images/states/maharashtra-sahyadri-sunrise.jpg"
                alt="Sahyadri hill fort battlements above sunrise cloud cover"
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover object-center opacity-90"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#18211D] via-[#18211D]/45 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#24352D]"
              />
              <div className="relative z-10 flex h-full flex-col justify-between p-6">
                <span className="inline-flex w-fit items-center rounded-full border border-[#E29A54]/60 bg-[#18211D]/85 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#E29A54]">
                  SAHYADRI
                </span>
                <p className="mt-24 font-mono text-[11px] text-[#F7F2E9] lg:mt-0">
                  Sahyadri hill-fort visual · Verify official fort signage on site
                </p>
              </div>
            </div>

            <div className="space-y-6 p-6 sm:p-8 lg:col-span-7 lg:p-10">
              <div className="space-y-2">
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#E29A54]">
                  FORTS THAT TELL A STORY
                </p>
                <h2
                  id="sahyadri-forts-heading"
                  className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
                >
                  Explore Maharashtra beyond the usual tourist checklist.
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-[#F7F2E9]">
                  Chhatrapati Shivaji Maharaj&apos;s hill-fort network transformed Sahyadri
                  geography into self-governing civic and strategic centers. Pair heritage
                  preparation with Safar Go&apos;s practical trail and local discovery utilities.
                </p>
              </div>

              <div
                className={[
                  "grid grid-cols-1 gap-3 sm:grid-cols-2 transition-all duration-500 motion-reduce:translate-y-0 motion-reduce:opacity-100",
                  isVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
                ].join(" ")}
              >
                {SAHYADRI_FORTS.map((fort) => (
                  <article
                    key={fort.id}
                    className="rounded-xl border border-white/15 bg-[#18211D]/85 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-white">{fort.name}</h3>
                      <span className="shrink-0 font-mono text-[11px] text-[#E29A54]">
                        {fort.district}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#F7F2E9]">{fort.role}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[#DED5C8]">
                      {fort.verifiedOverview}
                    </p>
                    <p className="mt-2 border-t border-white/10 pt-2 font-mono text-[11px] text-[#E29A54]">
                      Note: {fort.visitorNote}
                    </p>
                  </article>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/features/localpicks"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#E29A54] px-5 py-2 text-sm font-bold text-[#18211D] transition-colors hover:bg-[#d68c44]"
                >
                  <span>Browse Local Experiences</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/features/powermap"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/25 bg-[#18211D]/60 px-5 py-2 text-sm font-semibold text-[#F7F2E9] transition-colors hover:border-[#E29A54]"
                >
                  <span>Check Charging &amp; PowerMap</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
