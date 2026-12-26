"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ExternalLinkIcon, PassportDocumentIcon } from "@/components/ui/Icons";
import { EmptyState } from "@/components/ui/StateViews";
import { INDIA_VISA_PORTAL_URL, MEA_VISA_FACILITY_URL } from "../data/visas-official-data";
import {
  DEFAULT_VISA_QUERY,
  getCountryOptionsForMode,
  getDefaultCountryForMode,
  lookupVisaChecklist,
  MODE_OPTIONS,
  PURPOSE_OPTIONS,
  parseVisaQueryParams,
  serializeVisaQueryParams,
} from "../lib/visa-lookup";
import type { VisaPurpose, VisaQueryInput, VisaSourceStatus, VisaTravelMode } from "../types";
import { VisaSourceBanner } from "./VisaSourceBanner";

interface VisaCheckerExplorerProps {
  evaluatedAtIso: string;
}

const RESULT_STATUS_BADGE: Record<
  VisaSourceStatus,
  { label: string; variant: "success" | "amber" | "muted" }
> = {
  verified_official: {
    label: "Verified Official",
    variant: "success",
  },
  needs_verification: {
    label: "Needs Verification",
    variant: "amber",
  },
  unknown: {
    label: "Unknown",
    variant: "muted",
  },
};

export function VisaCheckerExplorer({ evaluatedAtIso }: VisaCheckerExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { input, hadInvalidParams } = useMemo(
    () => parseVisaQueryParams(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  const [draftCountry, setDraftCountry] = useState(input.country);
  const [draftPurpose, setDraftPurpose] = useState<VisaPurpose>(input.purpose);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setDraftCountry(input.country);
    setDraftPurpose(input.purpose);
  }, [input.country, input.purpose]);

  const nowMs = useMemo(() => {
    const parsed = new Date(evaluatedAtIso).getTime();
    return Number.isNaN(parsed) ? undefined : parsed;
  }, [evaluatedAtIso]);

  const countryOptions = useMemo(() => getCountryOptionsForMode(input.mode), [input.mode]);
  const activeModeMeta = MODE_OPTIONS.find((item) => item.id === input.mode) ?? MODE_OPTIONS[0];

  function updateQuery(nextInput: VisaQueryInput) {
    const params = serializeVisaQueryParams(nextInput);
    const activeState = searchParams.get("state");
    if (activeState) {
      params.set("state", activeState);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleModeSelect(nextMode: VisaTravelMode) {
    setCheckedItems({});
    updateQuery({
      mode: nextMode,
      country: getDefaultCountryForMode(nextMode),
      purpose: input.purpose,
    });
  }

  function handleCheckSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckedItems({});
    updateQuery({
      mode: input.mode,
      country: draftCountry,
      purpose: draftPurpose,
    });
  }

  function handleReset() {
    setCheckedItems({});
    updateQuery(DEFAULT_VISA_QUERY);
  }

  const result = useMemo(
    () => lookupVisaChecklist(input.mode, input.country, input.purpose),
    [input.mode, input.country, input.purpose],
  );

  const checkedCount = result
    ? result.documents.filter((_doc, idx) => Boolean(checkedItems[`${result.id}-${idx}`])).length
    : 0;
  const purposeLabel =
    PURPOSE_OPTIONS.find((option) => option.id === input.purpose)?.label ?? input.purpose;

  return (
    <div className="space-y-6">
      {hadInvalidParams ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-brand/40 bg-amber-soft px-4 py-3 text-xs text-text-primary"
        >
          <span>
            Unrecognized URL parameters were reset to valid options so visa guidance remains
            accurate.
          </span>
          <Button type="button" variant="outline" size="sm" onClick={handleReset}>
            Reset
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Badge variant="neutral">MEA · 122 destinations</Badge>
        <Badge variant="neutral">MHA e-Visa · 172 nationalities</Badge>
        <Badge variant="neutral">Curated official records · UK, Singapore &amp; 3 ILP states</Badge>
      </div>

      <Card>
        <CardHeader>
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <PassportDocumentIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <CardTitle>Choose travel direction &amp; destination</CardTitle>
              <CardDescription>
                Lookup is scoped exclusively to the indexed official government records listed
                above.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div role="tablist" aria-label="Travel direction" className="flex flex-wrap gap-2">
            {MODE_OPTIONS.map((option) => {
              const isSelected = input.mode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleModeSelect(option.id)}
                  className={[
                    "min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    isSelected
                      ? "border-accent bg-[var(--accent-cta-bg)] text-[var(--accent-cta-text)]"
                      : "border-border-subtle bg-surface text-text-primary hover:border-[var(--card-hover-border)] hover:bg-surface-elevated",
                  ].join(" ")}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleCheckSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block min-w-0 space-y-2">
                <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                  {activeModeMeta ? activeModeMeta.selectionLabel : "Destination"}
                </span>
                <select
                  value={draftCountry}
                  onChange={(event) => {
                    const nextCountry = event.target.value;
                    setDraftCountry(nextCountry);
                    setCheckedItems({});
                    updateQuery({
                      mode: input.mode,
                      country: nextCountry,
                      purpose: draftPurpose,
                    });
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {countryOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block min-w-0 space-y-2">
                <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                  Travel purpose
                </span>
                <select
                  value={draftPurpose}
                  onChange={(event) => {
                    const nextPurpose = event.target.value as VisaPurpose;
                    setDraftPurpose(nextPurpose);
                    setCheckedItems({});
                    updateQuery({
                      mode: input.mode,
                      country: draftCountry,
                      purpose: nextPurpose,
                    });
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {PURPOSE_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {input.mode === "domestic" ? (
              <p className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs text-text-muted">
                Indexed domestic permits currently include official Inner Line Permit portals for{" "}
                <strong className="text-text-primary">Nagaland</strong>,{" "}
                <strong className="text-text-primary">Arunachal Pradesh</strong>, and{" "}
                <strong className="text-text-primary">Mizoram</strong> only.
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="primary" size="md">
                Check requirements
              </Button>
              <Button type="button" variant="outline" size="md" onClick={handleReset}>
                Reset
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {result ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={RESULT_STATUS_BADGE[result.status].variant}>
                {RESULT_STATUS_BADGE[result.status].label}
              </Badge>
              <Badge variant="navy">{purposeLabel}</Badge>
            </div>
            <CardTitle className="text-xl text-navy-brand">
              {result.passport} → {result.destination}
            </CardTitle>
            <CardDescription className="text-base text-text-primary">
              {result.summary}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <dl className="grid grid-cols-1 gap-4 rounded-xl border border-border-subtle bg-surface p-4 md:grid-cols-3">
              <div className="min-w-0 space-y-1">
                <dt className="text-xs font-semibold tracking-wider text-text-label uppercase">
                  Stay limit / timing
                </dt>
                <dd className="text-sm leading-relaxed text-text-primary tabular-nums">
                  {result.stayLimit}
                </dd>
              </div>

              <div className="min-w-0 space-y-1">
                <dt className="text-xs font-semibold tracking-wider text-text-label uppercase">
                  Official fee
                </dt>
                <dd className="text-sm leading-relaxed font-medium text-text-primary tabular-nums">
                  {result.feeDisplay}
                </dd>
              </div>

              <div className="min-w-0 space-y-1">
                <dt className="text-xs font-semibold tracking-wider text-text-label uppercase">
                  Entry type
                </dt>
                <dd className="text-sm leading-relaxed text-text-primary">
                  {result.entryTypeDisplay}
                </dd>
              </div>
            </dl>

            <section
              aria-labelledby="visa-checklist-heading"
              className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 id="visa-checklist-heading" className="text-sm font-semibold text-navy-brand">
                    Documents
                  </h2>
                  <p className="text-xs text-text-muted">{result.checklistLabel}</p>
                </div>
                <span className="font-mono text-xs text-text-primary tabular-nums">
                  {checkedCount}/{result.documents.length} checked
                </span>
              </div>

              <ul className="space-y-2">
                {result.documents.map((doc, idx) => {
                  const itemKey = `${result.id}-${idx}`;
                  const isChecked = Boolean(checkedItems[itemKey]);
                  return (
                    <li key={itemKey}>
                      <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-border-subtle bg-surface-elevated px-3 py-2 text-sm text-text-primary transition-colors hover:border-[var(--card-hover-border)]">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(event) =>
                            setCheckedItems((prev) => ({
                              ...prev,
                              [itemKey]: event.target.checked,
                            }))
                          }
                          className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
                        />
                        <span className={isChecked ? "line-through opacity-70" : ""}>{doc}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section
                aria-labelledby="official-remarks-heading"
                className="min-w-0 space-y-2 rounded-xl border border-border-subtle bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="official-remarks-heading"
                    className="text-sm font-semibold text-navy-brand"
                  >
                    Official information
                  </h2>
                  <Badge variant="neutral">Source excerpt</Badge>
                </div>
                <p className="text-xs leading-relaxed text-text-primary break-words">
                  {result.officialRemarks}
                </p>
              </section>

              <section
                aria-labelledby="safargo-notes-heading"
                className="min-w-0 space-y-2 rounded-xl border border-amber-brand/30 bg-amber-soft/50 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 id="safargo-notes-heading" className="text-sm font-semibold text-navy-brand">
                    Safar Go interpretation
                  </h2>
                  <Badge variant="amber">Caveats &amp; scope</Badge>
                </div>
                <ul className="space-y-1.5 text-xs leading-relaxed text-text-primary">
                  {result.safarGoNotes.map((note) => (
                    <li key={note} className="flex items-start gap-2">
                      <span aria-hidden="true" className="text-accent">
                        •
                      </span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <VisaSourceBanner
              status={result.status}
              sourceLabel={result.sourceLabel}
              sourceUrl={result.sourceUrl}
              secondarySourceUrl={result.secondarySourceUrl}
              checkedAt={result.checkedAt}
              nowMs={nowMs}
            />
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          title={`No official record matched "${input.country}"`}
          description="Verify requirements directly via India's Ministry of External Affairs (MEA) portal or Indian Visa Online."
          actionLabel="Reset filters"
          onAction={handleReset}
        />
      )}

      <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
        <a
          href={MEA_VISA_FACILITY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] items-center gap-1 font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          MEA Visa Facility Portal
          <ExternalLinkIcon className="h-3.5 w-3.5" />
        </a>
        <a
          href={INDIA_VISA_PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] items-center gap-1 font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Indian Visa Online (MHA)
          <ExternalLinkIcon className="h-3.5 w-3.5" />
        </a>
      </div>

      <p
        role="note"
        className="rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 text-xs leading-relaxed text-text-muted"
      >
        <strong className="text-text-primary">Immigration reference only.</strong> Safar Go provides
        sourced reference information and does not provide immigration or legal advice. Requirements
        can change. Confirm the latest requirements with the relevant official authority before
        travel.
      </p>
    </div>
  );
}
