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
    body: "Pre-existing disease lookback windows (36–48 months), alcohol/intoxicant exclusions, and adventure-sports exclusions unless opted in.",
  },
  {
    title: "Check your UIN",
    body: "Insurer websites host multiple versions. Always compare the exact UIN printed on your own Policy Schedule.",
  },
];

type ClauseFilter = "all" | "covers" | "ped_freelook" | "exclusions" | "claims";

const CLAUSE_FILTERS: readonly { id: ClauseFilter; label: string }[] = [
  { id: "all", label: "All clauses" },
  { id: "covers", label: "Covers" },
  { id: "ped_freelook", label: "PED & Free-Look" },
  { id: "exclusions", label: "Exclusions" },
  { id: "claims", label: "Claims & Grievance" },
];

export function TravelInsuranceExplorer({ evaluatedAtIso }: TravelInsuranceExplorerProps) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [clauseFilter, setClauseFilter] = useState<ClauseFilter>("all");
  const [insurerQuery, setInsurerQuery] = useState("");

  const nowMs = useMemo(() => {
    const parsed = new Date(evaluatedAtIso).getTime();
    return Number.isNaN(parsed) ? undefined : parsed;
  }, [evaluatedAtIso]);

  const filteredPolicies = useMemo(() => {
    const q = insurerQuery.trim().toLowerCase();
    if (!q) return INSURANCE_OFFICIAL.policies;
    return INSURANCE_OFFICIAL.policies.filter(
      (p) =>
        p.insurer.toLowerCase().includes(q) ||
        p.product.toLowerCase().includes(q) ||
        p.uin.toLowerCase().includes(q),
    );
  }, [insurerQuery]);

  const showRow = (group: Exclude<ClauseFilter, "all">) =>
    clauseFilter === "all" || clauseFilter === group;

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
                Extracted directly from official Indian insurer policy wordings and Customer
                Information Sheets. No premiums, rankings, recommendations, or policy sales.
              </CardDescription>
            </div>
            <Badge variant="neutral">
              {filteredPolicies.length}/{INSURANCE_OFFICIAL.policies.length} Policy Wordings / CIS
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface p-3 md:flex-row md:items-center md:justify-between">
            <fieldset className="flex min-w-0 flex-wrap items-center gap-2">
              <legend className="sr-only">Filter policy clauses</legend>
              {CLAUSE_FILTERS.map((chip) => {
                const active = clauseFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setClauseFilter(chip.id)}
                    className={[
                      "min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      active
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border-subtle bg-surface-elevated text-text-primary hover:border-[var(--card-hover-border)]",
                    ].join(" ")}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </fieldset>

            <input
              type="search"
              value={insurerQuery}
              onChange={(event) => setInsurerQuery(event.target.value)}
              placeholder="Filter insurer, product, or UIN..."
              aria-label="Filter insurer, product, or UIN"
              className="min-h-[40px] w-full rounded-xl border border-border-subtle bg-surface-elevated px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:max-w-xs"
            />
          </div>

          {filteredPolicies.length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-surface px-4 py-8 text-center">
              <p className="text-sm text-text-muted">
                No insurer policy wording matched &ldquo;{insurerQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setInsurerQuery("")}
                className="mt-3 min-h-[36px] rounded-xl border border-border-subtle bg-surface-elevated px-3 py-1 text-xs font-semibold text-accent hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Clear search
              </button>
            </div>
          ) : (
            <>
          {/* Desktop / Tablet comparison table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[960px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-text-muted">
                  <th className="sticky left-0 z-10 min-w-[140px] bg-surface-elevated py-3 pr-4 font-semibold text-navy-brand">
                    Clause
                  </th>
                  {filteredPolicies.map((policy) => (
                    <th
                      key={policy.id}
                      className="min-w-[200px] py-3 pr-4 align-top font-semibold text-navy-brand"
                    >
                      <div className="text-[11px] font-medium text-text-muted">
                        {policy.insurer}
                      </div>
                      <div>{policy.product}</div>
                      <div className="mt-0.5 font-mono text-xs font-normal text-text-muted">
                        UIN: {policy.uin}
                      </div>
                      <div className="mt-1">
                        <Badge
                          variant={policy.status === "verified_official" ? "success" : "amber"}
                        >
                          {policy.status === "verified_official"
                            ? "Verified PDF"
                            : "Verify version"}
                        </Badge>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-text-primary">
                <tr>
                  <td className="sticky left-0 bg-surface-elevated py-3 pr-4 font-medium text-text-muted">
                    Document
                  </td>
                  {filteredPolicies.map((policy) => (
                    <td key={policy.id} className="py-3 pr-4 align-top">
                      {policy.document_type}
                    </td>
                  ))}
                </tr>
                {showRow("ped_freelook") ? (
                  <>
                    <tr>
                      <td className="sticky left-0 bg-surface-elevated py-3 pr-4 font-medium text-text-muted">
                        Pre-existing lookback
                      </td>
                      {filteredPolicies.map((policy) => (
                        <td key={policy.id} className="py-3 pr-4 align-top text-text-muted">
                          {policy.pre_existing_lookback}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="sticky left-0 bg-surface-elevated py-3 pr-4 font-medium text-text-muted">
                        Free-look period
                      </td>
                      {filteredPolicies.map((policy) => (
                        <td key={policy.id} className="py-3 pr-4 align-top text-text-muted">
                          {policy.free_look_period}
                        </td>
                      ))}
                    </tr>
                  </>
                ) : null}
                {showRow("covers") ? (
                  <tr>
                    <td className="sticky left-0 bg-surface-elevated py-3 pr-4 font-medium text-text-muted">
                      Covered highlights
                    </td>
                    {filteredPolicies.map((policy) => (
                      <td key={policy.id} className="py-3 pr-4 align-top">
                        <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-text-muted">
                          {policy.covered_highlights.map((highlight) => (
                            <li key={highlight}>{highlight}</li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                ) : null}
                {showRow("exclusions") ? (
                  <tr>
                    <td className="sticky left-0 bg-surface-elevated py-3 pr-4 font-medium text-text-muted">
                      Key exclusions
                    </td>
                    {filteredPolicies.map((policy) => (
                      <td key={policy.id} className="py-3 pr-4 align-top">
                        <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-text-muted">
                          {policy.key_exclusions.map((exclusion) => (
                            <li key={exclusion}>{exclusion}</li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                ) : null}
                {showRow("claims") ? (
                  <tr>
                    <td className="sticky left-0 bg-surface-elevated py-3 pr-4 font-medium text-text-muted">
                      Claims &amp; grievance
                    </td>
                    {filteredPolicies.map((policy) => (
                      <td key={policy.id} className="py-3 pr-4 align-top text-xs text-text-muted">
                        {policy.grievance_and_claims}
                      </td>
                    ))}
                  </tr>
                ) : null}
                <tr>
                  <td className="sticky left-0 bg-surface-elevated py-3 pr-4 font-medium text-text-muted">
                    Official PDF
                  </td>
                  {filteredPolicies.map((policy) => (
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
            {filteredPolicies.map((policy) => (
              <article
                key={policy.id}
                className="min-w-0 space-y-3 rounded-xl border border-border-subtle bg-surface p-4 [overflow-wrap:anywhere]"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-text-muted">{policy.insurer}</p>
                    <Badge variant={policy.status === "verified_official" ? "success" : "amber"}>
                      {policy.status === "verified_official" ? "Verified PDF" : "Verify version"}
                    </Badge>
                  </div>
                  <h3 className="text-base font-semibold text-navy-brand">{policy.product}</h3>
                  <p className="font-mono text-xs text-text-muted">UIN: {policy.uin}</p>
                  <p className="text-xs text-text-muted">{policy.document_type}</p>
                </div>

                <dl className="space-y-2 text-xs">
                  {showRow("ped_freelook") ? (
                    <>
                      <div>
                        <dt className="font-semibold text-text-primary">Pre-existing lookback</dt>
                        <dd className="text-text-muted">{policy.pre_existing_lookback}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-text-primary">Free-look period</dt>
                        <dd className="text-text-muted">{policy.free_look_period}</dd>
                      </div>
                    </>
                  ) : null}
                  {showRow("covers") ? (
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
                  ) : null}
                  {showRow("exclusions") ? (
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
                  ) : null}
                  {showRow("claims") ? (
                    <div>
                      <dt className="font-semibold text-text-primary">Claims &amp; grievance</dt>
                      <dd className="text-text-muted">{policy.grievance_and_claims}</dd>
                    </div>
                  ) : null}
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
            </>
          )}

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
