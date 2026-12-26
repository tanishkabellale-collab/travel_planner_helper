import type { Metadata } from "next";
import Link from "next/link";
import { PhoneCall, ArrowRight } from "lucide-react";
import { EMERGENCY_HELPLINES } from "@/lib/constants";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "All Helplines — India",
  description:
    "Verified national emergency and traveller helpline numbers for India, cached for offline access after one visit.",
};

const EXTRA_NATIONAL_LINES = [
  {
    number: "108",
    label: "Ambulance / Medical",
    subtitle: "State-run emergency medical transport across India",
    source: "National Health Mission",
  },
  {
    number: "1930",
    label: "Cyber Crime Helpline",
    subtitle: "Online financial fraud & UPI scam reporting",
    source: "Indian Cyber Crime Coordination Centre (MHA)",
  },
  {
    number: "1098",
    label: "Childline",
    subtitle: "Emergency support for children in distress (24×7)",
    source: "Ministry of Women & Child Development",
  },
] as const;

export default function HelplinesPage() {
  return (
    <div className="mx-auto max-w-[820px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
          India Helplines (Offline-ready)
        </h1>
        <p className="mt-2 text-[16px] text-[var(--ink-muted)]">
          Saved on your device automatically after one visit via service worker.
          For urgent emergencies, use the distraction-free{" "}
          <Link href="/emergency" className="font-bold text-[var(--maroon)] underline">
            Emergency SOS screen
          </Link>
          .
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
          Primary emergency numbers
        </h2>
        {EMERGENCY_HELPLINES.map((line) => (
          <a
            key={line.number}
            href={`tel:${line.number}`}
            className="gold-ornament-border flex min-h-[76px] items-center justify-between gap-4 rounded-[16px] bg-[var(--card)] px-5 py-4 hover:bg-[#FFF2D4]"
          >
            <div>
              <p className="font-bold text-[20px] text-[var(--ink)]">{line.label}</p>
              <p className="text-[14px] text-[var(--ink-muted)]">{line.subtitle}</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-[8px] bg-[var(--maroon)] px-4 py-2 text-[20px] font-bold text-[#FFF8EA] tabular-nums">
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
              {line.number}
            </span>
          </a>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
          Additional national support lines
        </h2>
        {EXTRA_NATIONAL_LINES.map((line) => (
          <a
            key={line.number}
            href={`tel:${line.number}`}
            className="gold-ornament-border flex min-h-[72px] items-center justify-between gap-4 rounded-[16px] bg-[var(--card)] px-5 py-4 hover:bg-[#FFF2D4]"
          >
            <div>
              <p className="font-bold text-[19px] text-[var(--ink)]">{line.label}</p>
              <p className="text-[14px] text-[var(--ink-muted)]">{line.subtitle}</p>
              <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                Source: {line.source}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-[8px] bg-[var(--green)] px-4 py-2 text-[19px] font-bold text-[#FFF8EA] tabular-nums">
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              {line.number}
            </span>
          </a>
        ))}
      </section>

      <Button asChild variant="outline">
        <Link href="/emergency">
          Open minimal Emergency SOS screen
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
