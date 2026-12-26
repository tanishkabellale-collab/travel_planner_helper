import Link from "next/link";
import { Compass, Clock, PhoneCall } from "lucide-react";
import { PalaceLineArt } from "./heritage-art";
import { Button } from "./ui/button";

interface ComingSoonPageProps {
  title: string;
  description: string;
  phase: string;
  section: string;
}

export function ComingSoonPage({
  title,
  description,
  phase,
  section,
}: ComingSoonPageProps) {
  return (
    <div className="mx-auto max-w-[760px] px-4 py-8 lg:px-8">
      <div className="gold-ornament-border relative overflow-hidden rounded-[16px] bg-[var(--card)] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--cream)] text-[var(--maroon)]">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {section} · Planned for {phase}
            </p>
            <h1 className="font-heading text-[32px] font-bold leading-tight text-[var(--maroon)]">
              {title}
            </h1>
          </div>
        </div>

        <p className="mt-4 max-w-[600px] text-[16px] text-[var(--ink)]">
          {description}
        </p>

        <div className="mt-6 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] p-4">
          <p className="text-[15px] text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Coming soon.</strong> We are
            finishing Phase 1 (verified Pune places, maps, reporting, admin
            verification, and emergency helplines) first so every feature launches
            with trustworthy sources.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="primary">
            <Link href="/explore">
              <Compass className="h-4 w-4" aria-hidden="true" />
              Explore Pune now
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/emergency">
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              Emergency helplines
            </Link>
          </Button>
        </div>

        <PalaceLineArt
          className="pointer-events-none mt-8 h-[72px] w-full opacity-35"
          stroke="#DDC08A"
        />
      </div>
    </div>
  );
}
