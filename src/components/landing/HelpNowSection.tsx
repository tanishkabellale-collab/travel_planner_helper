"use client";

import { useState } from "react";
import { HELP_NOW_OPTIONS, HelpNowModal } from "@/components/help/HelpNowModal";
import { BoltIcon } from "@/components/ui/Icons";

export function HelpNowSection() {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);

  function openTriage(optionId: string) {
    setSelectedPromptId(optionId);
    setModalOpen(true);
  }

  return (
    <section
      id="help-now"
      aria-labelledby="help-now-section-heading"
      className="border-t border-border-subtle bg-surface-elevated py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="rounded-2xl border border-border-subtle bg-navy-brand p-6 text-white sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-forest px-3 py-1 font-mono text-xs font-semibold text-white">
                <BoltIcon className="h-3.5 w-3.5 text-[var(--accent-cta-bg)]" />
                <span>HELP NOW · PROBLEM-FIRST GUIDANCE</span>
              </div>
              <h2
                id="help-now-section-heading"
                className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
              >
                What do you need help with?
              </h2>
              <p className="text-sm leading-relaxed text-white/90">
                Pick the situation you are facing. Safar Go guides you straight to the relevant
                utility or official emergency reference without making you search menus.
              </p>
            </div>

            <button
              type="button"
              onClick={() => openTriage("unsafe")}
              className="group inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--accent-cta-bg)] px-6 py-3 text-sm font-bold text-[var(--accent-cta-text)] transition-colors hover:bg-[var(--accent-cta-hover)]"
            >
              <BoltIcon className="h-4 w-4 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
              <span>Open Help Now Triage</span>
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {HELP_NOW_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => openTriage(option.id)}
                className="group flex min-h-[68px] items-center justify-between gap-3 rounded-xl border border-white/15 bg-forest p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--card-hover-border)]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white">{option.label}</p>
                  <p className="mt-0.5 truncate text-xs text-white/75">{option.sublabel}</p>
                </div>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-mono text-sm font-bold text-white transition-transform group-hover:translate-x-0.5"
                >
                  →
                </span>
              </button>
            ))}
          </div>

          <p className="mt-6 text-xs text-white/80">
            Prototype triage interaction only: in urgent danger or medical emergencies in India,
            call <strong className="text-white">112</strong> (or{" "}
            <strong className="text-white">108</strong> ambulance /{" "}
            <strong className="text-white">1091</strong> women helpline) immediately.
          </p>
        </div>
      </div>

      <HelpNowModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialOptionId={selectedPromptId}
      />
    </section>
  );
}
