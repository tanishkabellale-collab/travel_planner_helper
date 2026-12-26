"use client";

import { useState } from "react";
import { CheckSquare, ExternalLink, Scale, Shield } from "lucide-react";
import { INSURANCE_OFFICIAL } from "@/lib/official-data/loader";
import {
  AdviceDisclaimer,
  OfficialSourceBar,
} from "@/components/ui/official-source-bar";
import { RuleSearchBar } from "@/components/ui/rule-search-bar";

const CLAIM_CHECKLIST = [
  "Notify your insurer or 24×7 assistance desk immediately (check deadline — e.g. Go Digit notes 7 days for hospitalization).",
  "Save the policy certificate with its exact UIN (Unique Identification Number).",
  "Keep hospital admission notes, prescriptions, itemised bills, and discharge summary.",
  "For flight/baggage claims, keep boarding pass, baggage tag, and airline PIR / delay certificate.",
  "If a claim is rejected or delayed, write to the insurer's Grievance Redressal Officer (GRO) first.",
  "If unresolved after GRO review, escalate on IRDAI's Bima Bharosa portal or the Insurance Ombudsman.",
];

export function InsuranceClient() {
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  return (
    <div className="mx-auto max-w-[1040px] space-y-6 px-4 py-8 lg:px-8">
      <header className="rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border border-[var(--accent)]/40 bg-[var(--accent)]/12 text-[var(--accent)]">
            <Shield className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-heading text-[36px] font-semibold leading-tight text-[var(--text)]">
              Travel Insurance Guide &amp; Wording Comparison
            </h1>
            <p className="mt-1 text-[16px] text-[var(--muted)]">
              All-India plain-language comparison from official Indian insurer policy wordings
              (3 compared here; 5 of 8 total full PDFs fetched locally incl. SBI General &amp;
              Reliance Schengen). No premiums, rankings, or sales.
            </p>
          </div>
        </div>
      </header>

      <RuleSearchBar placeholder="Search insurance wording rules (e.g. pre-existing disease, free look, Bima Bharosa)…" />

      {/* Plain-language explainer */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            title: "What matters most",
            body: "Emergency medical & evacuation limits, cashless network availability, deductible/excess amounts, and exact trip cancellation triggers.",
          },
          {
            title: "Common traps",
            body: "Pre-existing disease lookback windows (commonly 36 months), alcohol/intoxicant exclusions, and adventure-sports exclusions unless opted in.",
          },
          {
            title: "Check your UIN",
            body: "Insurer websites host multiple versions. Always compare the exact UIN printed on your own Policy Schedule.",
          },
        ].map((card) => (
          <article
            key={card.title}
            className="rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-5"
          >
            <h2 className="font-heading text-[22px] font-semibold text-[var(--text)]">
              {card.title}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--muted)]">{card.body}</p>
          </article>
        ))}
      </section>

      {/* Side-by-side comparison */}
      <section className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <h2 className="flex items-center gap-2 font-heading text-[26px] font-semibold text-[var(--text)]">
          <Scale className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          Policy wording comparison (factual only)
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[var(--hairline)] text-[var(--muted)]">
                <th className="py-3 pr-4 font-medium">Clause</th>
                {INSURANCE_OFFICIAL.policies.map((p) => (
                  <th key={p.id} className="py-3 pr-4 font-semibold text-[var(--text)]">
                    <div>{p.product}</div>
                    <div className="text-[12px] font-normal text-[var(--muted)]">UIN: {p.uin}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)] text-[var(--text)]">
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Document</td>
                {INSURANCE_OFFICIAL.policies.map((p) => (
                  <td key={p.id} className="py-3 pr-4">
                    {p.document_type}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">
                  Pre-existing lookback
                </td>
                {INSURANCE_OFFICIAL.policies.map((p) => (
                  <td key={p.id} className="py-3 pr-4 text-[var(--muted)]">
                    {p.pre_existing_lookback}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Free-look period</td>
                {INSURANCE_OFFICIAL.policies.map((p) => (
                  <td key={p.id} className="py-3 pr-4 text-[var(--muted)]">
                    {p.free_look_period}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Covered highlights</td>
                {INSURANCE_OFFICIAL.policies.map((p) => (
                  <td key={p.id} className="py-3 pr-4">
                    <ul className="list-disc space-y-1 pl-4 text-[13px] text-[var(--muted)]">
                      {p.covered_highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Key exclusions</td>
                {INSURANCE_OFFICIAL.policies.map((p) => (
                  <td key={p.id} className="py-3 pr-4">
                    <ul className="list-disc space-y-1 pl-4 text-[13px] text-[var(--muted)]">
                      {p.key_exclusions.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Official PDF</td>
                {INSURANCE_OFFICIAL.policies.map((p) => (
                  <td key={p.id} className="py-3 pr-4">
                    <a
                      href={p.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent)] underline"
                    >
                      Open PDF <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <div className="mt-1 text-[12px] text-[var(--muted)]">
                      Pub: {p.published_date || "Unknown"}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <OfficialSourceBar
          status="verified_official"
          sourceUrl={INSURANCE_OFFICIAL.regulator.bima_bharosa_url}
          sourceLabel="IRDAI Bima Bharosa Grievance Portal (Escalation after insurer GRO)"
          checkedAt={INSURANCE_OFFICIAL.regulator.fetched_at}
          staleAfterDays={30}
          note={`${INSURANCE_OFFICIAL.supplementary_faq.insurer} FAQ PDF saved as supplementary reference only (not a full wording). ${INSURANCE_OFFICIAL.regulator.irdai_note}`}
        />
      </section>

      {/* Claim checklist */}
      <section className="space-y-3 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <h2 className="flex items-center gap-2 font-heading text-[24px] font-semibold text-[var(--text)]">
          <CheckSquare className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          Claim &amp; grievance checklist
        </h2>
        <ul className="space-y-2">
          {CLAIM_CHECKLIST.map((item, idx) => (
            <li key={item}>
              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/50 px-3 py-2.5 text-[15px] text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={!!checked[idx]}
                  onChange={(e) => setChecked((prev) => ({ ...prev, [idx]: e.target.checked }))}
                  className="mt-1 h-4 w-4 accent-[var(--accent)]"
                />
                <span className={checked[idx] ? "line-through text-[var(--muted)]" : ""}>
                  {item}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <AdviceDisclaimer topic="insurance or legal" />
    </div>
  );
}
