"use client";

import Link from "next/link";
import { useSafarState } from "@/components/state/StateContext";
import { Badge } from "@/components/ui/Badge";
import { STATE_THEMES, type SupportedStateId } from "@/lib/state-theme";

interface ScaffoldedStateBannerProps {
  stateId: SupportedStateId;
}

export function ScaffoldedStateBanner({ stateId }: ScaffoldedStateBannerProps) {
  const { clearSelectedState } = useSafarState();
  const state = STATE_THEMES.find((s) => s.id === stateId);
  if (!state) return null;

  return (
    <section
      aria-label={`${state.name} regional preview`}
      className="relative overflow-hidden text-white"
      style={{
        background: `linear-gradient(135deg, ${state.forestHex} 0%, ${state.accentHex} 145%)`,
      }}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="muted">{state.eyebrow}</Badge>
          <span className="inline-flex items-center rounded-full border border-white/30 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-white">
            Theme Scaffolded · Detailed UI Coming Soon
          </span>
        </div>

        <div className="max-w-2xl space-y-3">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Explore {state.name}
          </h1>
          <p className="text-base leading-relaxed text-white/90 sm:text-lg">
            {state.heritageSummary} Full destination storytelling and approved state photography are
            coming next. All six-state official-data tools are ready below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={`/features/localpicks?state=${state.id}`}
            className="inline-flex min-h-[44px] items-center rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#18211D] transition-colors hover:bg-white/90"
          >
            Official Local Experiences →
          </Link>
          <Link
            href={`/features/verified-care?state=${state.id}`}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-white/35 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
          >
            Government Hospitals
          </Link>
          <Link
            href="/"
            onClick={() => clearSelectedState()}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-white/25 px-4 py-2.5 text-sm font-medium text-white/90 transition-colors hover:border-white hover:text-white"
          >
            ← All India States
          </Link>
        </div>
      </div>
    </section>
  );
}
