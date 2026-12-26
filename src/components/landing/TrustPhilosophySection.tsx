"use client";

import { useEffect, useRef, useState } from "react";

interface TrustBadgeDefinition {
  symbol: string;
  label: string;
  description: string;
  toneClass: string;
}

const TRUST_BADGES: readonly TrustBadgeDefinition[] = [
  {
    symbol: "✓",
    label: "Official source",
    description: "Published by statutory transport boards, civic portals, or official registries.",
    toneClass: "border-success/30 bg-success-soft text-success",
  },
  {
    symbol: "✓",
    label: "Verified information",
    description: "Cross-checked with explicit audit timestamps and documented evidence.",
    toneClass: "border-success/30 bg-success-soft text-success",
  },
  {
    symbol: "✓",
    label: "Community reported",
    description: "Recent traveler or local host reports (such as PowerMap status or crowd logs).",
    toneClass: "border-border-subtle bg-navy-soft text-navy-brand",
  },
  {
    symbol: "≈",
    label: "Estimated",
    description: "Deterministic heuristic rankings, fee sums, or distance approximations.",
    toneClass: "border-border-subtle bg-surface-elevated text-text-primary",
  },
  {
    symbol: "◌",
    label: "Sample / demo data",
    description: "Synthetic hackathon records explicitly separated from live real-world telemetry.",
    toneClass:
      "border-[var(--card-hover-border)]/60 bg-[var(--state-secondary-soft)] text-text-primary",
  },
  {
    symbol: "⚠",
    label: "Needs verification",
    description: "Unknown fees, expired evidence, seasonal closures, or unverified local listings.",
    toneClass: "border-coral/50 bg-coral-soft text-accent-hover",
  },
] as const;

export function TrustPhilosophySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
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
      id="trust-framework"
      ref={sectionRef}
      aria-labelledby="trust-framework-heading"
      className="border-t border-border-subtle bg-surface py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 sm:px-6">
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-label">
            SAFAR TRUST STANDARD
          </p>
          <h2
            id="trust-framework-heading"
            className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl"
          >
            Travel with information you can trust.
          </h2>
          <p className="text-sm leading-relaxed text-text-muted sm:text-base">
            Every recommendation across Connectivity, PowerMap, Verified Care, Menu Lens, and Local
            Experiences discloses where its facts come from—and never hides uncertainty.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRUST_BADGES.map((item, index) => (
            <div
              key={item.label}
              style={{ transitionDelay: `${index * 60}ms` }}
              className={[
                "rounded-[18px] border border-border-subtle bg-surface-elevated p-5 transition-all duration-300 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none",
                revealed ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
              ].join(" ")}
            >
              <span
                className={[
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold",
                  item.toneClass,
                ].join(" ")}
              >
                <span aria-hidden="true">{item.symbol}</span>
                <span>{item.label}</span>
              </span>

              <p className="mt-3 text-sm leading-relaxed text-text-muted">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
