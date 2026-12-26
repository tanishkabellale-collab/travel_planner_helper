import { Scale } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";

const FAIR_PRICE_ROWS = [
  { item: "Auto-rickshaw base & per-km fare (Pune)", range: "Unknown", note: "Requires latest official Pune RTO notification before publishing." },
  { item: "Airport prepaid taxi to central Pune", range: "Unknown", note: "Check official counter inside Pune Airport arrivals; no invented rate listed." },
  { item: "Bottled drinking water (1 L)", range: "Unknown", note: "Verify printed MRP on the bottle before paying." },
  { item: "Local clinic general consultation", range: "See checked doctor cards", note: "Only dated, confirmed doctor fees appear in /doctors." },
];

export default function FairPricesPage() {
  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Scale className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Fair Prices Guide
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Every price must carry an official source and date. Unverified
              prices honestly stay <strong>Unknown</strong>.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {FAIR_PRICE_ROWS.map((row) => (
          <article
            key={row.item}
            className="gold-ornament-border flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[var(--card)] p-5"
          >
            <div className="max-w-[580px]">
              <h2 className="text-[18px] font-bold text-[var(--ink)]">{row.item}</h2>
              <p className="mt-1 text-[14px] text-[var(--ink-muted)]">{row.note}</p>
            </div>
            <div className="text-right space-y-1">
              <p className="font-bold text-[var(--maroon)]">{row.range}</p>
              <StatusBadge status="unknown" />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
