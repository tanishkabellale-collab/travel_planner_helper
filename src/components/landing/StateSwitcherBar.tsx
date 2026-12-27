"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSafarState } from "@/components/state/StateContext";
import { STATE_THEMES, type SupportedStateId } from "@/lib/state-theme";

interface StateSwitcherBarProps {
  activeState: SupportedStateId;
  caption: string;
}

export function StateSwitcherBar({ activeState, caption }: StateSwitcherBarProps) {
  const router = useRouter();
  const { setSelectedState, clearSelectedState } = useSafarState();

  useEffect(() => {
    // Keep URL ?state= navigation synchronized when a live state page mounts via direct link.
    if (typeof window !== "undefined" && window.location.search.includes("state=")) {
      setSelectedState(activeState);
    }
  }, [activeState, setSelectedState]);

  function handleExploreIndia() {
    clearSelectedState();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-5">
      <div className="space-y-2">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-white/85">
          State-Driven Safar Go Experience · Switch Region
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExploreIndia}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/40 bg-black/30 px-3 py-1 text-xs font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-[#18211D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span aria-hidden="true">←</span>
            <span>Explore India</span>
          </button>

          {STATE_THEMES.map((state) => {
            const isActive = state.id === activeState;
            const href = `/?state=${state.id}`;

            if (state.isLiveTheme) {
              return (
                <Link
                  key={state.id}
                  href={href}
                  onClick={() => setSelectedState(state.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={[
                    "inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    isActive
                      ? "border-white bg-white text-[var(--navy-brand)]"
                      : "border-white/30 bg-black/25 text-white hover:border-white hover:bg-black/40",
                  ].join(" ")}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: state.accentHex }}
                  />
                  <span>{state.name}</span>
                  {isActive ? (
                    <span className="font-mono text-[10px] opacity-80">· Active</span>
                  ) : null}
                </Link>
              );
            }

            return (
              <span
                key={state.id}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/20 bg-black/20 px-3 py-1 text-xs font-medium text-white/85"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: state.accentHex }}
                />
                <span>{state.name}</span>
                <span className="font-mono text-[10px] opacity-75">· Soon</span>
              </span>
            );
          })}
        </div>
      </div>

      <p className="font-mono text-[11px] text-white/85">{caption}</p>
    </div>
  );
}
