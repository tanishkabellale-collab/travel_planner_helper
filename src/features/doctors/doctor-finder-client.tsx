"use client";

import Link from "next/link";
import { useState } from "react";
import { Stethoscope, Flag, Languages, IndianRupee } from "lucide-react";
import type { PlaceSummary } from "@/lib/types";
import { formatFactValue, formatShortDate } from "@/lib/utils";
import { StatusBadge, DemoBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/state-panels";
import { Button } from "@/components/ui/button";

export function DoctorFinderClient({ places }: { places: PlaceSummary[] }) {
  const [lang, setLang] = useState("");
  const [cashlessOnly, setCashlessOnly] = useState(false);
  const [maxFee, setMaxFee] = useState<number>(0);

  const doctors = places.filter((p) => {
    if (p.type !== "doctor" && p.type !== "hospital") return false;
    if (lang) {
      const f = p.facts.find((x) => x.key === "languages" && x.status !== "unknown");
      if (!f || !Array.isArray(f.value) || !f.value.includes(lang)) return false;
    }
    if (cashlessOnly) {
      const f = p.facts.find((x) => x.key === "cashless" && x.status !== "unknown");
      if (!f || f.value !== true) return false;
    }
    if (maxFee > 0) {
      const f = p.facts.find((x) => x.key === "fee_min" && x.status !== "unknown");
      if (!f || typeof f.value !== "number" || f.value > maxFee) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-[1060px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Stethoscope className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold leading-tight text-[var(--maroon)]">
              Doctor & Clinic Finder
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Filter by spoken language, cashless billing, and checked fee range.
              In a medical emergency, dial{" "}
              <a href="tel:112" className="font-bold text-[var(--danger)] underline">
                112
              </a>
              .
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[14px] font-semibold">
            <Languages className="h-4 w-4 text-[var(--maroon)]" aria-hidden="true" />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              aria-label="Language spoken"
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-white px-3 text-[15px]"
            >
              <option value="">Any language</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Marathi">Marathi</option>
              <option value="French">French</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-[14px] font-semibold">
            <IndianRupee className="h-4 w-4 text-[var(--maroon)]" aria-hidden="true" />
            <select
              value={maxFee}
              onChange={(e) => setMaxFee(Number(e.target.value))}
              aria-label="Maximum starting fee"
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-white px-3 text-[15px]"
            >
              <option value={0}>Any fee</option>
              <option value={500}>Up to ₹500 min</option>
              <option value={800}>Up to ₹800 min</option>
            </select>
          </label>

          <button
            type="button"
            aria-pressed={cashlessOnly}
            onClick={() => setCashlessOnly((v) => !v)}
            className={`min-h-[44px] rounded-full border px-4 text-[14px] font-semibold cursor-pointer ${
              cashlessOnly
                ? "border-[var(--green)] bg-[var(--green)] text-[#FFF8EA]"
                : "border-[var(--border)] bg-[var(--cream)] text-[var(--ink)]"
            }`}
          >
            Cashless only
          </button>
        </div>
      </div>

      {doctors.length === 0 ? (
        <EmptyState
          title="No matching doctors"
          message="Unknown fees and languages are excluded when filtered. Try broadening your filters."
          actionLabel="Clear filters"
          onAction={() => {
            setLang("");
            setCashlessOnly(false);
            setMaxFee(0);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {doctors.map((doc) => {
            const spec = doc.facts.find((f) => f.key === "speciality");
            const langs = doc.facts.find((f) => f.key === "languages");
            const feeMin = doc.facts.find((f) => f.key === "fee_min");
            const feeMax = doc.facts.find((f) => f.key === "fee_max");
            const cashless = doc.facts.find((f) => f.key === "cashless");
            const checked = doc.facts
              .map((f) => f.checked_at)
              .filter((x): x is string => Boolean(x))
              .sort()
              .at(-1);
            const sources = Array.from(
              new Set(doc.facts.map((f) => f.source_name).filter(Boolean))
            );

            return (
              <article
                key={doc.id}
                className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 space-y-3"
              >
                <div className="flex flex-wrap gap-2">
                  {doc.is_demo ? <DemoBadge /> : null}
                  <StatusBadge status={doc.overall_status} />
                </div>
                <div>
                  <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
                    {doc.name}
                  </h2>
                  <p className="text-[14px] text-[var(--ink-muted)]">
                    {spec ? formatFactValue(spec.value) : "General"} · {doc.address ?? doc.city}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-2 text-[14px]">
                  <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                    <dt className="text-[12px] text-[var(--ink-muted)]">Fee range</dt>
                    <dd className="font-bold tabular-nums">
                      {feeMin?.status !== "unknown" && feeMin?.value !== null
                        ? `₹${feeMin?.value}${feeMax?.value ? `–₹${feeMax.value}` : ""}`
                        : "Unknown"}
                    </dd>
                  </div>
                  <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                    <dt className="text-[12px] text-[var(--ink-muted)]">Cashless</dt>
                    <dd className="font-bold">
                      {cashless ? formatFactValue(cashless.value) : "Unknown"}
                    </dd>
                  </div>
                  <div className="col-span-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                    <dt className="text-[12px] text-[var(--ink-muted)]">Languages</dt>
                    <dd className="font-semibold">
                      {langs ? formatFactValue(langs.value) : "Unknown"}
                    </dd>
                  </div>
                </dl>

                <p className="text-[13px] text-[var(--ink-muted)]">
                  <strong>Source:</strong> {sources.join(" · ") || "Unknown"} ·{" "}
                  <strong>Checked:</strong> {formatShortDate(checked)}
                </p>

                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="primary" size="sm">
                    <Link href={`/places/${doc.id}`}>View details</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/report?place=${doc.id}`}>
                      <Flag className="h-4 w-4" aria-hidden="true" />
                      Report fee/info
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
