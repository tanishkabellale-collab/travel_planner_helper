"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { INSURANCE_OFFICIAL, INSURANCE_RULES_STALE_DAYS } from "../data/insurance-official-data";
import { InsuranceSourceBanner } from "./InsuranceSourceBanner";

interface TravelInsuranceExplorerProps {
  evaluatedAtIso: string;
}

const CLAIM_CHECKLIST: readonly string[] = [
  "Notify your insurer or 24×7 assistance desk immediately (check deadline — e.g. Go Digit notes 7 days for hospitalization).",
  "Save the policy certificate with its exact UIN (Unique Identification Number).",
  "Keep hospital admission notes, prescriptions, itemised bills, and discharge summary.",
  "For flight/baggage claims, keep boarding pass, baggage tag, and airline PIR / delay certificate.",
  "If a claim is rejected or delayed, write to the insurer's Grievance Redressal Officer (GRO) first.",
  "If unresolved after GRO review, escalate on IRDAI's Bima Bharosa portal or the Insurance Ombudsman.",
];

const EXPLAINER_CARDS: readonly { title: string; body: string }[] = [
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
];

export function TravelInsuranceExplorer({ evaluatedAtIso }: TravelInsuranceExplorerProps) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  const nowMs = useMemo(() => {
    const parsed = new Date(evaluatedAtIso).getTime();
    return Number.isNaN(parsed) ? undefined : parsed;
  }, [evaluatedAtIso]);

  const checkedCount = CLAIM_CHECKLIST.filter((_item, idx) => Boolean(checked[idx])).length;

  return (
    <div className="space-y-6">
      {/* Plain-language explainer cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {EXPLAINER_CARDS.map((card) => (
          <Card key={card.title}>
            <CardHeader>
              <CardTitle>{card.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-text-muted">{card.body}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Policy wording comparison */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <CardTitle>Policy wording comparison (factual only)</CardTitle>
              <CardDescription>
                Extracted directly from official Indian insurer policy wording PDFs. No premiums,
                rankings, recommendations, or policy sales.
              </CardDescription>
            </div>
            <Badge variant="neutral">5 Policy Wordings (verify older PDFs)</Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Desktop / Tablet comparison table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-text-muted">
                  <th className="py-3 pr-4 font-semibold text-navy-brand">Clause</th>
                  {INSURANCE_OFFICIAL.policies.map((policy) => (
                    <th
                      key={policy.id}
                      className="py-3 pr-4 align-top font-semibold text-navy-brand"
                    >
                      <div className="text-[11px] font-medium text-text-muted">
                        {policy.insurer}
                      </div>
                      <div>{policy.product}</div>
                      <div className="mt-0.5 font-mono text-xs font-normal text-text-muted">
                        UIN: {policy.uin}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-text-primary">
                <tr>
                  <td className="py-3 pr-4 font-medium text-text-muted">Document</td>
                  {INSURANCE_OFFICIAL.policies.map((policy) => (
                    <td key={policy.id} className="py-3 pr-4 align-top">
                      {policy.document_type}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-text-muted">Pre-existing lookback</td>
                  {INSURANCE_OFFICIAL.policies.map((policy) => (
                    <td key={policy.id} className="py-3 pr-4 align-top text-text-muted">
                      {policy.pre_existing_lookback}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-text-muted">Free-look period</td>
                  {INSURANCE_OFFICIAL.policies.map((policy) => (
                    <td key={policy.id} className="py-3 pr-4 align-top text-text-muted">
                      {policy.free_look_period}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-text-muted">Covered highlights</td>
                  {INSURANCE_OFFICIAL.policies.map((policy) => (
                    <td key={policy.id} className="py-3 pr-4 align-top">
                      <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-text-muted">
                        {policy.covered_highlights.map((highlight) => (
                          <li key={highlight}>{highlight}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-text-muted">Key exclusions</td>
                  {INSURANCE_OFFICIAL.policies.map((policy) => (
                    <td key={policy.id} className="py-3 pr-4 align-top">
                      <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-text-muted">
                        {policy.key_exclusions.map((exclusion) => (
                          <li key={exclusion}>{exclusion}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-text-muted">Claims &amp; grievance</td>
                  {INSURANCE_OFFICIAL.policies.map((policy) => (
                    <td key={policy.id} className="py-3 pr-4 align-top text-xs text-text-muted">
                      {policy.grievance_and_claims}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-text-muted">Official PDF</td>
                  {INSURANCE_OFFICIAL.policies.map((policy) => (
                    <td key={policy.id} className="py-3 pr-4 align-top">
                      <a
                        href={policy.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <span>Open PDF</span>
                        <ExternalLinkIcon className="h-3.5 w-3.5" />
                      </a>
                      <div className="mt-1 font-mono text-xs text-text-muted tabular-nums">
                        Pub: {policy.published_date || "Unknown"}
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Mobile stacked policy cards */}
          <div className="space-y-4 md:hidden">
            {INSURANCE_OFFICIAL.policies.map((policy) => (
              <article
                key={policy.id}
                className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4"
              >
                <div>
                  <p className="text-xs font-medium text-text-muted">{policy.insurer}</p>
                  <h3 className="text-base font-semibold text-navy-brand">{policy.product}</h3>
                  <p className="font-mono text-xs text-text-muted">UIN: {policy.uin}</p>
                  <p className="mt-1 text-xs text-text-muted">{policy.document_type}</p>
                </div>

                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="font-semibold text-text-primary">Pre-existing lookback</dt>
                    <dd className="text-text-muted">{policy.pre_existing_lookback}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-text-primary">Free-look period</dt>
                    <dd className="text-text-muted">{policy.free_look_period}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-text-primary">Covered highlights</dt>
                    <dd>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-text-muted">
                        {policy.covered_highlights.map((highlight) => (
                          <li key={highlight}>{highlight}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-text-primary">Key exclusions</dt>
                    <dd>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-text-muted">
                        {policy.key_exclusions.map((exclusion) => (
                          <li key={exclusion}>{exclusion}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-text-primary">Claims &amp; grievance</dt>
                    <dd className="text-text-muted">{policy.grievance_and_claims}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <a
                    href={policy.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span>Open official PDF</span>
                    <ExternalLinkIcon className="h-3.5 w-3.5" />
                  </a>
                  <span className="font-mono text-xs text-text-muted tabular-nums">
                    Pub: {policy.published_date || "Unknown"}
                  </span>
                </div>
              </article>
            ))}
          </div>

          <InsuranceSourceBanner
            status={INSURANCE_OFFICIAL.regulator.status}
            sourceUrl={INSURANCE_OFFICIAL.regulator.bima_bharosa_url}
            sourceLabel="IRDAI Bima Bharosa Grievance Portal (Escalation after insurer GRO)"
            checkedAt={INSURANCE_OFFICIAL.regulator.fetched_at}
            staleAfterDays={INSURANCE_RULES_STALE_DAYS}
            note={`${INSURANCE_OFFICIAL.supplementary_faq.insurer} FAQ PDF saved as supplementary reference only (not a full wording). ${INSURANCE_OFFICIAL.regulator.irdai_note}`}
            nowMs={nowMs}
          />
        </CardContent>
      </Card>

      {/* Claim & grievance checklist */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <CardTitle>Claim &amp; grievance checklist</CardTitle>
              <CardDescription>
                Interactive browser-view checklist to keep documentation ready before and after a
                claim.
              </CardDescription>
            </div>
            <span className="font-mono text-xs text-text-primary tabular-nums">
              {checkedCount}/{CLAIM_CHECKLIST.length} checked
            </span>
          </div>
        </CardHeader>

        <CardContent>
          <ul className="space-y-2">
            {CLAIM_CHECKLIST.map((item, idx) => {
              const isDone = Boolean(checked[idx]);
              return (
                <li key={item}>
                  <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-sm text-text-primary transition-colors hover:border-[var(--card-hover-border)]">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={(event) =>
                        setChecked((prev) => ({
                          ...prev,
                          [idx]: event.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
                    />
                    <span className={isDone ? "line-through opacity-70" : ""}>{item}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      <p
        role="note"
        className="rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 text-xs leading-relaxed text-text-muted"
      >
        <strong className="text-text-primary">Note:</strong> Policy wordings, sub-limits,
        deductibles, and endorsements change across versions and schedules. Confirm the exact UIN on
        your own policy document before travelling. Safar Go provides sourced reference information
        — not insurance or legal advice.
      </p>
    </div>
  );
}
