"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import {
  type AgeAssuranceStatus,
  type AgeGroup,
  evaluateCompanionEligibility,
} from "@/features/solo-companions/lib/safety";

export function SoloCompanionsExplorer() {
  const [ageGroup, setAgeGroup] = useState<AgeGroup>("unknown");
  const [assurance, setAssurance] = useState<AgeAssuranceStatus>("unverified");
  const [optIn, setOptIn] = useState(false);

  const result = useMemo(
    () =>
      evaluateCompanionEligibility({
        ageGroup,
        ageAssuranceStatus: assurance,
        companionOptIn: optIn,
      }),
    [ageGroup, assurance, optIn],
  );

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs sm:text-sm"
      >
        <p className="text-red-950">
          <span className="font-semibold">Safety Gate Active:</span> Real-world stranger meetups are
          disabled. Accounts under 18 are strictly blocked from adult companion discovery and
          private stranger messaging.
        </p>
        <Badge variant="danger">Meetups Disabled</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5 lg:col-span-6">
          <h2 className="text-base font-bold text-text-primary">Eligibility Gate Simulator</h2>

          <div className="space-y-1.5">
            <label htmlFor="age-group" className="block text-xs font-semibold text-text-muted">
              Account age group
            </label>
            <select
              id="age-group"
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
            >
              <option value="unknown">Unknown</option>
              <option value="minor">Under 18 (Minor)</option>
              <option value="adult">18+ (Adult)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="assurance" className="block text-xs font-semibold text-text-muted">
              Age assurance status
            </label>
            <select
              id="assurance"
              value={assurance}
              onChange={(e) => setAssurance(e.target.value as AgeAssuranceStatus)}
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
            >
              <option value="unverified">Unverified (self-declared insufficient)</option>
              <option value="pending">Pending moderator review</option>
              <option value="moderator_verified">Moderator verified</option>
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-text-primary">
            <input
              type="checkbox"
              checked={optIn}
              onChange={(e) => setOptIn(e.target.checked)}
              className="h-4 w-4 rounded border-border-subtle"
            />
            <span>Explicitly opt in to adult companion discovery</span>
          </label>
        </section>

        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-text-primary">Decision</h2>
            <Badge variant={result.eligibleForAdultDiscovery ? "success" : "danger"}>
              {result.eligibleForAdultDiscovery ? "Discovery Eligible" : "Blocked"}
            </Badge>
          </div>
          <p className="text-sm leading-relaxed text-text-muted">{result.reason}</p>

          <div className="space-y-2 border-t border-border-subtle pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
              Safe Alternatives
            </p>
            <ul className="space-y-2">
              {result.safeAlternatives.map((alt) => (
                <li key={alt.href}>
                  <Link
                    href={alt.href}
                    className="block rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-xs font-semibold text-text-primary hover:border-accent"
                  >
                    {alt.label} →
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
