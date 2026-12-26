"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { BoltIcon, CloseIcon } from "@/components/ui/Icons";

export interface HelpOption {
  id: string;
  label: string;
  sublabel: string;
  guidance: string;
  links: readonly {
    label: string;
    href: string;
    isAvailable: boolean;
  }[];
  emergencyNote?: string;
}

export const HELP_NOW_OPTIONS: readonly HelpOption[] = [
  {
    id: "unsafe",
    label: "I don't feel safe",
    sublabel: "Immediate helpline reference & safety context",
    guidance:
      "Move toward a well-lit public space or verified transit station. If you are in immediate danger in India, call official emergency services directly.",
    emergencyNote: "India Emergency: 112 · Women Helpline: 1091 · Police: 100",
    links: [
      {
        label: "Open Women-First Safety",
        href: "/features/women-safety",
        isAvailable: true,
      },
      {
        label: "Find Reliable Connectivity",
        href: "/connectivity",
        isAvailable: true,
      },
    ],
  },
  {
    id: "medical",
    label: "Medical help",
    sublabel: "Clinics, hospitals & emergency lines",
    guidance:
      "For urgent symptoms or emergencies, contact local emergency medical dispatch immediately. Use Verified Care Finder only for general clinic/specialist discovery.",
    emergencyNote: "India Emergency: 112 · Ambulance: 108",
    links: [
      {
        label: "Open Verified Care Finder",
        href: "/features/verified-care",
        isAvailable: true,
      },
      {
        label: "Open Travel Insurance Guide",
        href: "/features/travel-insurance",
        isAvailable: true,
      },
    ],
  },
  {
    id: "lost",
    label: "Lost / navigation",
    sublabel: "Signal, power & local transit pointers",
    guidance:
      "Check nearby public Wi-Fi hotspots or offline connectivity tips first, locate battery charging points if your phone is low, and verify public transport corridors.",
    links: [
      {
        label: "Open Connectivity Finder",
        href: "/connectivity",
        isAvailable: true,
      },
      {
        label: "Open Power Map",
        href: "/features/powermap",
        isAvailable: true,
      },
      {
        label: "Local Transport Preview (Coming Soon)",
        href: "/features/preview/local-transport",
        isAvailable: false,
      },
    ],
  },
  {
    id: "payment",
    label: "Payment problem",
    sublabel: "UPI, card & fee clarification",
    guidance:
      "Keep digital receipts, confirm itemized totals before paying, and consult currency/fee reference tools for fair estimates.",
    links: [
      {
        label: "Open Currency & Payment Helper",
        href: "/features/currency-helper",
        isAvailable: true,
      },
      {
        label: "Fair Price & Scam Guide (Coming Soon)",
        href: "/features/preview/fair-price",
        isAvailable: false,
      },
    ],
  },
  {
    id: "transport",
    label: "Transport problem",
    sublabel: "Metered fares, disruptions & route help",
    guidance:
      "Verify state-regulated auto/taxi meter baselines when available and keep airport/disruption checklists handy for bookings.",
    links: [
      {
        label: "Fair Price & Scam Guide (Coming Soon)",
        href: "/features/preview/fair-price",
        isAvailable: false,
      },
      {
        label: "Flight & Baggage Assist",
        href: "/features/flight-assist",
        isAvailable: true,
      },
    ],
  },
  {
    id: "other",
    label: "Something else",
    sublabel: "Menu allergens, local tips & phrases",
    guidance:
      "Decode unfamiliar menus offline, browse verified neighborhood suggestions, or preview essential regional phrases.",
    links: [
      {
        label: "Open Menu Lens",
        href: "/features/menulens",
        isAvailable: true,
      },
      {
        label: "Open Local Experiences",
        href: "/features/localpicks",
        isAvailable: true,
      },
      {
        label: "Language & Phrase Helper (Coming Soon)",
        href: "/features/preview/language-helper",
        isAvailable: false,
      },
    ],
  },
] as const;

interface HelpNowModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialOptionId?: string | null;
}

export function HelpNowModal({ isOpen, onClose, initialOptionId = null }: HelpNowModalProps) {
  const [selectedId, setSelectedId] = useState<string>(initialOptionId ?? "unsafe");
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (initialOptionId) {
      setSelectedId(initialOptionId);
    }
  }, [initialOptionId]);

  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedOption =
    HELP_NOW_OPTIONS.find((item) => item.id === selectedId) ?? HELP_NOW_OPTIONS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-now-modal-title"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#18211D]/70 backdrop-blur-[1px]"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle bg-navy-brand px-6 py-4 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent-cta-bg)] text-xs font-bold text-[var(--accent-cta-text)]"
              >
                <BoltIcon className="h-3.5 w-3.5" />
              </span>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white/90">
                Help Now · Prototype Triage
              </span>
            </div>
            <h2 id="help-now-modal-title" className="mt-1 text-lg font-bold text-white sm:text-xl">
              What do you need help with?
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close Help Now dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {HELP_NOW_OPTIONS.map((option) => {
              const active = selectedOption?.id === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedId(option.id)}
                  aria-pressed={active}
                  className={[
                    "min-h-[56px] rounded-xl border p-3.5 text-left transition-colors",
                    active
                      ? "border-[#E29A54] bg-[#FDF3E7] text-[#18211D]"
                      : "border-border-subtle bg-surface text-text-primary hover:border-[#E29A54]/70 hover:bg-surface-elevated",
                  ].join(" ")}
                >
                  <p className="text-sm font-semibold text-[#18211D]">{option.label}</p>
                  <p className="mt-0.5 text-xs text-[#625D55]">{option.sublabel}</p>
                </button>
              );
            })}
          </div>

          {selectedOption ? (
            <div className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#18211D]">{selectedOption.label}</h3>
                <Badge variant="amber">Prototype Guidance</Badge>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#625D55]">
                {selectedOption.guidance}
              </p>
              {selectedOption.emergencyNote ? (
                <div className="mt-3 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 font-mono text-xs font-medium text-danger">
                  {selectedOption.emergencyNote}
                </div>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                {selectedOption.links.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={[
                      "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
                      item.isAvailable
                        ? "bg-[#18211D] text-white hover:bg-[#24352D]"
                        : "border border-border-subtle bg-surface-elevated text-[#18211D] hover:border-[#E29A54]",
                    ].join(" ")}
                  >
                    <span>{item.label}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <p className="text-xs leading-relaxed text-[#756F66]">
            Prototype triage only: Safar Go does not dispatch emergency responders, verify real-time
            area safety automatically, or provide medical diagnoses.
          </p>
        </div>
      </div>
    </div>
  );
}
