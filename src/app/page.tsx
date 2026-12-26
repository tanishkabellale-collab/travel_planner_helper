import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Flag,
  PhoneCall,
  ShieldCheck,
} from "lucide-react";
import { PalaceLineArt } from "@/components/heritage-art";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-[1160px] px-4 py-6 lg:px-8 lg:py-10 space-y-8">
      {/* Hero Banner */}
      <section className="gold-ornament-border relative overflow-hidden rounded-[16px] bg-[var(--card)] p-6 sm:p-8 lg:p-10">
        <div className="relative z-10 max-w-[680px]">
          <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--cream)] px-3 py-1 text-[13px] font-semibold text-[var(--maroon)]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Launch city: Pune · Phase 1 Foundation
          </p>
          <h1 className="mt-4 font-heading text-[38px] font-bold leading-[1.08] text-[var(--maroon)] sm:text-[48px]">
            Travel India with facts you can actually trust.
          </h1>
          <p className="mt-3 text-[17px] leading-relaxed text-[var(--ink-muted)]">
            Every place on Travelerly lists verified local facts — accessibility,
            doctors, WiFi, and charging — along with its source, last checked
            date, and status. Built for interstate, solo, women, disabled, and
            foreign travellers. Not a booking site.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="primary" size="lg">
              <Link href="/explore">
                <Compass className="h-5 w-5" aria-hidden="true" />
                Explore Pune
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="maroon" size="lg">
              <Link href="/emergency">
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
                Emergency (112)
              </Link>
            </Button>
          </div>
        </div>

        <PalaceLineArt
          className="pointer-events-none absolute -bottom-2 right-0 hidden h-[132px] w-[420px] opacity-30 lg:block"
          stroke="#C99A42"
        />
      </section>

      {/* Phase 1 Core Workflows */}
      <section aria-labelledby="phase1-heading">
        <h2
          id="phase1-heading"
          className="font-heading text-[30px] font-bold text-[var(--maroon)]"
        >
          Ready to use in Phase 1
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/explore"
            className="gold-ornament-border group rounded-[16px] bg-[var(--card)] p-5 transition-colors hover:bg-[#FFF3DC]"
          >
            <Compass className="h-6 w-6 text-[var(--maroon)]" aria-hidden="true" />
            <h3 className="mt-3 font-heading text-[24px] font-bold text-[var(--ink)]">
              Explore & Map
            </h3>
            <p className="mt-1 text-[15px] text-[var(--ink-muted)]">
              Search, filter known facts, inspect OpenFreeMap pins, and read
              every source and check date.
            </p>
          </Link>

          <Link
            href="/report"
            className="gold-ornament-border group rounded-[16px] bg-[var(--card)] p-5 transition-colors hover:bg-[#FFF3DC]"
          >
            <Flag className="h-6 w-6 text-[var(--maroon)]" aria-hidden="true" />
            <h3 className="mt-3 font-heading text-[24px] font-bold text-[var(--ink)]">
              Report a change
            </h3>
            <p className="mt-1 text-[15px] text-[var(--ink-muted)]">
              Spotted an outdated fee or broken socket? Submit a report — it stays
              pending until verified.
            </p>
          </Link>

          <Link
            href="/admin"
            className="gold-ornament-border group rounded-[16px] bg-[var(--card)] p-5 transition-colors hover:bg-[#FFF3DC]"
          >
            <ClipboardCheck className="h-6 w-6 text-[var(--green)]" aria-hidden="true" />
            <h3 className="mt-3 font-heading text-[24px] font-bold text-[var(--ink)]">
              Admin queue
            </h3>
            <p className="mt-1 text-[15px] text-[var(--ink-muted)]">
              Review pending reports side-by-side and approve updates directly
              into the audit log.
            </p>
          </Link>

          <Link
            href="/emergency"
            className="gold-ornament-border group rounded-[16px] bg-[var(--card)] p-5 transition-colors hover:bg-[#FFF3DC]"
          >
            <PhoneCall className="h-6 w-6 text-[var(--danger)]" aria-hidden="true" />
            <h3 className="mt-3 font-heading text-[24px] font-bold text-[var(--ink)]">
              Emergency SOS
            </h3>
            <p className="mt-1 text-[15px] text-[var(--ink-muted)]">
              Instant tap-to-call 112, Women 181, Tourist 1363, and Railway 139.
              No login or map needed.
            </p>
          </Link>
        </div>
      </section>

      {/* Trust Principles */}
      <section className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <h2 className="font-heading text-[28px] font-bold text-[var(--maroon)]">
          Our trust rules
        </h2>
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <li className="flex items-start gap-2.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--green)]" aria-hidden="true" />
            <span className="text-[15px] text-[var(--ink)]">
              User reports never overwrite a verified fact until an admin approves
              them.
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--green)]" aria-hidden="true" />
            <span className="text-[15px] text-[var(--ink)]">
              Unknown stays unknown. No green tick without verification, and
              filters match known facts only.
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--green)]" aria-hidden="true" />
            <span className="text-[15px] text-[var(--ink)]">
              Demo places use invented names and a visible badge. We never attach
              invented facts to real places.
            </span>
          </li>
        </ul>
      </section>

      {/* Phase 2 Preview Note */}
      <section className="rounded-[16px] border border-[var(--border)] bg-[var(--cream)] p-5">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
          Coming in Phase 2
        </p>
        <p className="mt-1 text-[16px] text-[var(--ink)]">
          Six-stop scroll journey (Choose a state, Plan, Travel, Eat, Stay safe,
          Get help) with state SVG themes for Rajasthan, Maharashtra, Kerala, and
          Himachal Pradesh, plus reduced-motion and animation-off controls.
        </p>
      </section>
    </div>
  );
}
