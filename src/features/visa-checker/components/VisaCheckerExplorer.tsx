"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ExternalLinkIcon, PassportDocumentIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { OFFLINE_CACHE_KEYS, saveOfflineSnapshot } from "@/features/shared-dhruv/offline-cache";
import {
  DEFAULT_VISA_QUERY,
  INDIA_VISA_PORTAL_URL,
  MEA_VISA_FACILITY_URL,
  MODE_OPTIONS,
  PURPOSE_OPTIONS,
} from "../lib/visa-constants";
import { filterCountryOptions, POPULAR_COUNTRIES_BY_MODE } from "../lib/visa-search";
import type {
  VisaChecklistResult,
  VisaPurpose,
  VisaQueryInput,
  VisaSourceStatus,
  VisaTravelMode,
} from "../types";
import { VisaSourceBanner } from "./VisaSourceBanner";

interface VisaCheckerExplorerProps {
  evaluatedAtIso: string;
  optionsByMode: Record<VisaTravelMode, readonly string[]>;
  initialInput: VisaQueryInput;
  initialResult: VisaChecklistResult | null;
  initialHadInvalidParams: boolean;
}

const VALID_MODES = new Set<VisaTravelMode>(["outbound", "inbound", "domestic"]);
const VALID_PURPOSES = new Set<VisaPurpose>(["tourism", "business", "medical"]);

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

function getDefaultCountry(
  mode: VisaTravelMode,
  optionsByMode: Record<VisaTravelMode, readonly string[]>,
): string {
  const opts = optionsByMode[mode];
  if (mode === "inbound") {
    return opts.find((item) => item === "United Kingdom (UK)") ?? opts[0] ?? "United Kingdom (UK)";
  }
  if (mode === "domestic") {
    return opts[0] ?? "Nagaland";
  }
  return opts.find((item) => item === "United Kingdom") ?? opts[0] ?? "United Kingdom";
}

function serializeParams(input: VisaQueryInput): URLSearchParams {
  const params = new URLSearchParams();
  params.set("mode", input.mode);
  params.set("country", input.country);
  params.set("purpose", input.purpose);
  return params;
}

export function VisaCheckerExplorer({
  evaluatedAtIso,
  optionsByMode,
  initialInput,
  initialResult,
  initialHadInvalidParams,
}: VisaCheckerExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { input, hadInvalidParams } = useMemo(() => {
    const rawMode = searchParams.get("mode");
    const rawPurpose = searchParams.get("purpose");
    const rawCountry = searchParams.get("country");

    if (rawMode === null && rawPurpose === null && rawCountry === null) {
      return { input: initialInput, hadInvalidParams: initialHadInvalidParams };
    }

    let invalid = false;
    let mode: VisaTravelMode = DEFAULT_VISA_QUERY.mode;
    if (rawMode !== null) {
      if (VALID_MODES.has(rawMode as VisaTravelMode)) {
        mode = rawMode as VisaTravelMode;
      } else {
        invalid = true;
      }
    }

    let purpose: VisaPurpose = DEFAULT_VISA_QUERY.purpose;
    if (rawPurpose !== null) {
      if (VALID_PURPOSES.has(rawPurpose as VisaPurpose)) {
        purpose = rawPurpose as VisaPurpose;
      } else {
        invalid = true;
      }
    }

    const modeOptions = optionsByMode[mode];
    let country = getDefaultCountry(mode, optionsByMode);
    if (rawCountry !== null) {
      const normalized = rawCountry.trim().toLowerCase();
      const matched = modeOptions.find((option) => option.toLowerCase() === normalized);
      if (matched) {
        country = matched;
      } else {
        invalid = true;
      }
    }

    return { input: { mode, country, purpose }, hadInvalidParams: invalid };
  }, [initialHadInvalidParams, initialInput, optionsByMode, searchParams]);

  const [draftCountry, setDraftCountry] = useState(input.country);
  const [countrySearch, setCountrySearch] = useState("");
  const [draftPurpose, setDraftPurpose] = useState<VisaPurpose>(input.purpose);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [result, setResult] = useState<VisaChecklistResult | null>(initialResult);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const initialKeyRef = useRef(
    `${initialInput.mode}|${initialInput.country}|${initialInput.purpose}`,
  );
  const skipFirstFetchRef = useRef(true);

  useEffect(() => {
    setDraftCountry(input.country);
    setDraftPurpose(input.purpose);
  }, [input.country, input.purpose]);

  useEffect(() => {
    if (result) {
      saveOfflineSnapshot(OFFLINE_CACHE_KEYS.visa, result);
    }
  }, [result]);

  useEffect(() => {
    const queryKey = `${input.mode}|${input.country}|${input.purpose}`;
    if (skipFirstFetchRef.current && queryKey === initialKeyRef.current && retryTick === 0) {
      skipFirstFetchRef.current = false;
      return;
    }
    skipFirstFetchRef.current = false;

    const controller = new AbortController();
    setIsLoading(true);
    setErrorMsg(null);

    const qs = serializeParams(input).toString();
    fetch(`/api/visas?${qs}`, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 404) {
          setResult(null);
          return;
        }
        if (!res.ok) {
          throw new Error("Could not load visa guidance right now.");
        }
        const json = (await res.json()) as { result: VisaChecklistResult };
        setResult(json.result);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMsg("Could not load visa requirements from the server. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [input, retryTick]);

  const nowMs = useMemo(() => {
    const parsed = new Date(evaluatedAtIso).getTime();
    return Number.isNaN(parsed) ? undefined : parsed;
  }, [evaluatedAtIso]);

  const countryOptions = optionsByMode[input.mode];
  const filteredCountryOptions = useMemo(
    () => filterCountryOptions(countryOptions, countrySearch),
    [countryOptions, countrySearch],
  );
  const popularOptions = useMemo(
    () => POPULAR_COUNTRIES_BY_MODE[input.mode].filter((name) => countryOptions.includes(name)),
    [countryOptions, input.mode],
  );
  const activeModeMeta = MODE_OPTIONS.find((item) => item.id === input.mode) ?? MODE_OPTIONS[0];

  function updateQuery(nextInput: VisaQueryInput) {
    const params = serializeParams(nextInput);
    const activeState = searchParams.get("state");
    if (activeState) {
      params.set("state", activeState);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleModeSelect(nextMode: VisaTravelMode) {
    setCheckedItems({});
    setCountrySearch("");
    setCopiedSummary(false);
    updateQuery({
      mode: nextMode,
      country: getDefaultCountry(nextMode, optionsByMode),
      purpose: input.purpose,
    });
  }

  function handleCheckSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckedItems({});
    setCopiedSummary(false);
    updateQuery({
      mode: input.mode,
      country: draftCountry,
      purpose: draftPurpose,
    });
  }

  function handleReset() {
    setCheckedItems({});
    setCountrySearch("");
    setCopiedSummary(false);
    updateQuery(DEFAULT_VISA_QUERY);
  }

  async function handleCopySummary() {
    if (!result) return;
    const lines = [
      `Safar Go Visa Reference: ${result.passport} -> ${result.destination} (${purposeLabel})`,
      `Status: ${RESULT_STATUS_BADGE[result.status].label}`,
      `Entry type: ${result.entryTypeDisplay}`,
      `Stay limit: ${result.stayLimit}`,
      `Official fee: ${result.feeDisplay}`,
      `Documents (${checkedCount}/${result.documents.length} checked):`,
      ...result.documents.map((doc, idx) =>
        `${checkedItems[`${result.id}-${idx}`] ? "[x]" : "[ ]"} ${doc}`,
      ),
      `Source: ${result.sourceLabel} (${result.sourceUrl})`,
      `Checked: ${result.checkedAt ?? "Unknown"}`,
      "Note: Reference only — verify with official embassy/immigration portal before travel.",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      setCopiedSummary(false);
    }
  }

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  }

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
        <Badge variant="neutral">Curated · UK, SG &amp; 3 ILP states</Badge>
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
            {popularOptions.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-text-muted">Quick pick:</span>
                {popularOptions.map((name) => {
                  const isActive = input.country === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setDraftCountry(name);
                        setCountrySearch("");
                        setCheckedItems({});
                        setCopiedSummary(false);
                        updateQuery({
                          mode: input.mode,
                          country: name,
                          purpose: draftPurpose,
                        });
                      }}
                      className={[
                        "min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                        isActive
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border-subtle bg-surface text-text-primary hover:border-[var(--card-hover-border)] hover:bg-surface-elevated",
                      ].join(" ")}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0 space-y-2">
                <label className="block min-w-0 space-y-1.5">
                  <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                    {activeModeMeta ? activeModeMeta.selectionLabel : "Destination"}
                  </span>
                  <input
                    type="search"
                    value={countrySearch}
                    onChange={(event) => setCountrySearch(event.target.value)}
                    placeholder={`Search ${countryOptions.length} options (e.g. Japan, UK, France)...`}
                    aria-label="Filter country list"
                    className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  />
                </label>
                <select
                  aria-label={activeModeMeta ? activeModeMeta.selectionLabel : "Destination"}
                  value={filteredCountryOptions.includes(draftCountry) ? draftCountry : ""}
                  onChange={(event) => {
                    const nextCountry = event.target.value;
                    if (!nextCountry) return;
                    setDraftCountry(nextCountry);
                    setCheckedItems({});
                    setCopiedSummary(false);
                    updateQuery({
                      mode: input.mode,
                      country: nextCountry,
                      purpose: draftPurpose,
                    });
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {filteredCountryOptions.length === 0 ? (
                    <option value="">No matches for &ldquo;{countrySearch}&rdquo;</option>
                  ) : !filteredCountryOptions.includes(draftCountry) ? (
                    <option value="">
                      Select from {filteredCountryOptions.length} match
                      {filteredCountryOptions.length === 1 ? "" : "es"}...
                    </option>
                  ) : null}
                  {filteredCountryOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {countrySearch.trim() ? (
                  <p className="text-[11px] text-text-muted tabular-nums">
                    Showing {filteredCountryOptions.length} of {countryOptions.length} indexed
                    records.
                  </p>
                ) : null}
              </div>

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
                    setCopiedSummary(false);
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

      {isLoading ? (
        <LoadingState label="Checking official visa records..." rows={4} />
      ) : errorMsg ? (
        <ErrorState
          title="Visa lookup unavailable"
          message={errorMsg}
          onRetry={() => setRetryTick((t) => t + 1)}
        />
      ) : result ? (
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
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-text-primary tabular-nums">
                    {checkedCount}/{result.documents.length} checked
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={handleCopySummary}>
                    {copiedSummary ? "Copied summary" : "Copy summary"}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={handleCopyShareLink}>
                    {copiedLink ? "Link copied" : "Share link"}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
                    Print checklist
                  </Button>
                  <Link
                    href="/features/my-travel-kit"
                    className="inline-flex min-h-[34px] items-center rounded-lg border border-border-subtle bg-surface px-3 text-xs font-medium text-navy-brand hover:bg-surface-elevated"
                  >
                    Pocket Kit
                  </Link>
                </div>
              </div>

              <div
                role="progressbar"
                aria-valuenow={checkedCount}
                aria-valuemin={0}
                aria-valuemax={result.documents.length}
                aria-label="Document checklist progress"
                className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated"
              >
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-200"
                  style={{
                    width: `${result.documents.length > 0 ? Math.round((checkedCount / result.documents.length) * 100) : 0}%`,
                  }}
                />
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
