"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ExternalLinkIcon, PlaneIcon } from "@/components/ui/Icons";
import { DGCA_OTP_SUMMARY } from "../data/dgca-otp-summary";
import { AIRSEWA_PORTAL_URL, FLIGHT_OFFICIAL_SOURCES } from "../data/flights-official-data";
import { buildAirlineClaimLetter } from "../lib/claim-letter";
import {
  DEFAULT_FLIGHT_INPUT,
  evaluateFlightRights,
  getDefaultNoticeForIncident,
  INCIDENT_OPTIONS,
  NOTICE_OPTIONS,
  parseFlightQueryParams,
  serializeFlightQueryParams,
} from "../lib/flight-rules";
import type { FlightIncident, FlightRuleInput, FlightScope, NoticeWindow } from "../types";
import { FlightSourceBanner } from "./FlightSourceBanner";

interface FlightAssistExplorerProps {
  evaluatedAtIso: string;
}

export function FlightAssistExplorer({ evaluatedAtIso }: FlightAssistExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { input, hadInvalidParams } = useMemo(
    () => parseFlightQueryParams(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  const [checkedEvidence, setCheckedEvidence] = useState<Record<string, boolean>>({});
  const [blockTimeDraft, setBlockTimeDraft] = useState(String(input.blockTimeHours));
  const [distanceDraft, setDistanceDraft] = useState(String(input.distanceKm));
  const [showLetterBuilder, setShowLetterBuilder] = useState(false);
  const [letterCopied, setLetterCopied] = useState(false);
  const [claimDetails, setClaimDetails] = useState({
    passengerName: "",
    airlineName: "",
    flightNumber: "",
    pnr: "",
    travelDate: "",
    route: "",
    pirOrRef: "",
    extraNotes: "",
  });

  useEffect(() => {
    setBlockTimeDraft(String(input.blockTimeHours));
  }, [input.blockTimeHours]);

  useEffect(() => {
    setDistanceDraft(String(input.distanceKm));
  }, [input.distanceKm]);

  const nowMs = useMemo(() => {
    const parsed = new Date(evaluatedAtIso).getTime();
    return Number.isNaN(parsed) ? undefined : parsed;
  }, [evaluatedAtIso]);

  function updateQuery(nextInput: Required<FlightRuleInput>) {
    const nextParams = serializeFlightQueryParams(nextInput);
    const activeState = searchParams.get("state");
    if (activeState) {
      nextParams.set("state", activeState);
    }
    const qs = nextParams.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleIncidentSelect(nextIncident: FlightIncident) {
    setCheckedEvidence({});
    updateQuery({
      ...input,
      incident: nextIncident,
      notice: getDefaultNoticeForIncident(nextIncident),
    });
  }

  function handleScopeChange(nextScope: FlightScope) {
    updateQuery({
      ...input,
      scope: nextScope,
    });
  }

  function handleNoticeChange(nextNotice: NoticeWindow) {
    updateQuery({
      ...input,
      notice: nextNotice,
    });
  }

  function handleBlockTimeBlur() {
    const parsed = Number(blockTimeDraft);
    const clamped =
      Number.isFinite(parsed) && parsed >= 0.5 && parsed <= 24
        ? parsed
        : DEFAULT_FLIGHT_INPUT.blockTimeHours;
    setBlockTimeDraft(String(clamped));
    if (clamped !== input.blockTimeHours) {
      updateQuery({
        ...input,
        blockTimeHours: clamped,
      });
    }
  }

  function handleDistanceBlur() {
    const parsed = Number(distanceDraft);
    const clamped =
      Number.isFinite(parsed) && parsed >= 100 && parsed <= 25000
        ? parsed
        : DEFAULT_FLIGHT_INPUT.distanceKm;
    setDistanceDraft(String(clamped));
    if (clamped !== input.distanceKm) {
      updateQuery({
        ...input,
        distanceKm: clamped,
      });
    }
  }

  function handleReset() {
    setCheckedEvidence({});
    updateQuery(DEFAULT_FLIGHT_INPUT);
  }

  const result = useMemo(() => evaluateFlightRights(input), [input]);
  const sourceRecord = FLIGHT_OFFICIAL_SOURCES[result.sourceId];
  const checkedEvidenceList = result.evidenceToKeep.filter((item) => checkedEvidence[item]);
  const readyEvidenceCount = checkedEvidenceList.length;
  const claimLetter = useMemo(
    () => buildAirlineClaimLetter(result, claimDetails, checkedEvidenceList),
    [checkedEvidenceList, claimDetails, result],
  );

  async function handleCopyLetter() {
    try {
      await navigator.clipboard.writeText(claimLetter.body);
      setLetterCopied(true);
      window.setTimeout(() => setLetterCopied(false), 2500);
    } catch {
      setLetterCopied(false);
    }
  }

  function handleDownloadLetter() {
    const blob = new Blob([claimLetter.body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `safargo-flight-grievance-${input.incident}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {hadInvalidParams ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-brand/40 bg-amber-soft px-4 py-3 text-xs text-text-primary"
        >
          <span>
            Some unrecognized URL filter values were replaced with safe defaults so guidance stays
            accurate.
          </span>
          <Button type="button" variant="outline" size="sm" onClick={handleReset}>
            Reset filters
          </Button>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <PlaneIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <CardTitle>What happened on your trip?</CardTitle>
                <CardDescription>
                  Choose an incident category and flight context to view official DGCA rules and
                  required documentation.
                </CardDescription>
              </div>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
              Reset
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold tracking-wider text-text-label uppercase">
              Incident category
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {INCIDENT_OPTIONS.map((option) => {
                const isSelected = input.incident === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleIncidentSelect(option.id)}
                    className={[
                      "flex min-h-[56px] min-w-0 flex-col items-start justify-center rounded-xl border px-4 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      isSelected
                        ? "border-accent bg-[var(--accent-cta-bg)] text-[var(--accent-cta-text)]"
                        : "border-border-subtle bg-surface text-text-primary hover:border-[var(--card-hover-border)] hover:bg-surface-elevated",
                    ].join(" ")}
                  >
                    <span className="text-sm font-semibold">{option.label}</span>
                    <span
                      className={[
                        "line-clamp-1 text-xs",
                        isSelected ? "opacity-90" : "text-text-muted",
                      ].join(" ")}
                    >
                      {option.shortHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block min-w-0 space-y-2">
              <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                Flight scope
              </span>
              <select
                value={input.scope}
                onChange={(event) => handleScopeChange(event.target.value as FlightScope)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <option value="domestic">Domestic (within India)</option>
                <option value="international">International (to / from India)</option>
              </select>
            </label>

            <label className="block min-w-0 space-y-2">
              <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                Notice given or situation
              </span>
              <select
                value={input.notice}
                onChange={(event) => handleNoticeChange(event.target.value as NoticeWindow)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {NOTICE_OPTIONS[input.incident].map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {input.incident === "cancellation" || input.incident === "delay" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block min-w-0 space-y-2">
                <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                  Scheduled block time (hours)
                </span>
                <input
                  type="number"
                  min={0.5}
                  max={24}
                  step={0.5}
                  value={blockTimeDraft}
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    setBlockTimeDraft(nextVal);
                    const parsed = Number(nextVal);
                    if (Number.isFinite(parsed) && parsed >= 0.5 && parsed <= 24) {
                      updateQuery({ ...input, blockTimeHours: parsed });
                    }
                  }}
                  onBlur={handleBlockTimeBlur}
                  className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 self-end rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary">
                <input
                  type="checkbox"
                  checked={input.extraordinaryCircumstance}
                  onChange={(event) =>
                    updateQuery({
                      ...input,
                      extraordinaryCircumstance: event.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span>Weather / ATC / force majeure</span>
              </label>

              {input.incident === "cancellation" ? (
                <label className="flex min-h-[44px] cursor-pointer items-center gap-3 self-end rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary">
                  <input
                    type="checkbox"
                    checked={input.contactDetailsProvided}
                    onChange={(event) =>
                      updateQuery({
                        ...input,
                        contactDetailsProvided: event.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>Contact details shared at booking</span>
                </label>
              ) : null}
            </div>
          ) : null}

          {input.incident === "downgrade" && input.scope === "international" ? (
            <label className="block max-w-xs space-y-2">
              <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                International sector distance (km)
              </span>
              <input
                type="number"
                min={100}
                max={25000}
                step={100}
                value={distanceDraft}
                onChange={(event) => {
                  const nextVal = event.target.value;
                  setDistanceDraft(nextVal);
                  const parsed = Number(nextVal);
                  if (Number.isFinite(parsed) && parsed >= 100 && parsed <= 25000) {
                    updateQuery({ ...input, distanceKm: parsed });
                  }
                }}
                onBlur={handleDistanceBlur}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              />
            </label>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    result.status === "verified_official"
                      ? "success"
                      : result.status === "needs_verification"
                        ? "amber"
                        : "muted"
                  }
                >
                  {result.status === "verified_official"
                    ? "Verified Official Regulation"
                    : result.status === "needs_verification"
                      ? "Needs Verification"
                      : "Unknown Statutory Cap"}
                </Badge>
                <Badge variant="neutral">
                  {input.scope === "domestic" ? "Domestic India" : "International"}
                </Badge>
              </div>
              <CardTitle className="text-xl text-navy-brand">{result.title}</CardTitle>
            </div>
          </div>
          <CardDescription className="text-base text-text-primary">
            {result.entitlement}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div
            className={[
              "rounded-xl border px-4 py-3 text-sm font-medium leading-relaxed",
              result.status === "verified_official"
                ? "border-accent/30 bg-accent-soft text-text-primary"
                : "border-amber-brand/40 bg-amber-soft text-text-primary",
            ].join(" ")}
          >
            {result.compensationRule}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section
              aria-labelledby="evidence-heading"
              className="min-w-0 space-y-3 rounded-xl border border-border-subtle bg-surface p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 id="evidence-heading" className="text-sm font-semibold text-navy-brand">
                  Evidence checklist to keep
                </h2>
                <span className="font-mono text-xs text-text-muted tabular-nums">
                  {readyEvidenceCount}/{result.evidenceToKeep.length} checked
                </span>
              </div>
              <ul className="space-y-2">
                {result.evidenceToKeep.map((item) => {
                  const checked = Boolean(checkedEvidence[item]);
                  return (
                    <li key={item}>
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg p-1.5 text-sm text-text-primary transition-colors hover:bg-surface-elevated">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(event) =>
                            setCheckedEvidence((prev) => ({
                              ...prev,
                              [item]: event.target.checked,
                            }))
                          }
                          className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
                        />
                        <span className={checked ? "line-through opacity-70" : ""}>{item}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section
              aria-labelledby="escalation-heading"
              className="min-w-0 space-y-3 rounded-xl border border-border-subtle bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="escalation-heading" className="text-sm font-semibold text-navy-brand">
                  Complaint &amp; escalation steps
                </h2>
                <a
                  href={AIRSEWA_PORTAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Open AirSewa
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              </div>
              <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-text-muted">
                {result.complaintSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section
              aria-labelledby="exceptions-heading"
              className="min-w-0 space-y-2 rounded-xl border border-border-subtle bg-surface p-4"
            >
              <h2 id="exceptions-heading" className="text-sm font-semibold text-navy-brand">
                Exceptions &amp; exclusions
              </h2>
              <ul className="space-y-1.5 text-xs leading-relaxed text-text-muted">
                {result.exceptions.map((exception) => (
                  <li key={exception} className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-accent">
                      •
                    </span>
                    <span>{exception}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section
              aria-labelledby="eligibility-heading"
              className="min-w-0 space-y-2 rounded-xl border border-border-subtle bg-surface p-4"
            >
              <h2 id="eligibility-heading" className="text-sm font-semibold text-navy-brand">
                Eligibility &amp; claim notes
              </h2>
              <ul className="space-y-1.5 text-xs leading-relaxed text-text-muted">
                {result.eligibilityNotes.map((note) => (
                  <li key={note} className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-navy-brand">
                      •
                    </span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <FlightSourceBanner
            status={result.status}
            citation={result.citation}
            sourceUrl={result.sourceUrl}
            sourceRecord={sourceRecord}
            nowMs={nowMs}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <CardTitle>Draft Nodal Officer / AirSewa complaint letter</CardTitle>
              <CardDescription>
                Generate a formal, rule-cited grievance email ready to send to your airline or paste
                into AirSewa. Processed 100% in your browser — nothing is stored or uploaded.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant={showLetterBuilder ? "outline" : "primary"}
              size="sm"
              onClick={() => setShowLetterBuilder((prev) => !prev)}
            >
              {showLetterBuilder ? "Hide letter builder" : "Draft complaint letter"}
            </Button>
          </div>
        </CardHeader>

        {showLetterBuilder ? (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { key: "passengerName", label: "Passenger name", placeholder: "Full name on ticket" },
                { key: "airlineName", label: "Airline", placeholder: "e.g. IndiGo, Air India" },
                { key: "flightNumber", label: "Flight number", placeholder: "e.g. 6E-512" },
                { key: "pnr", label: "PNR / booking ref", placeholder: "6-char PNR" },
                { key: "travelDate", label: "Travel date", placeholder: "YYYY-MM-DD" },
                { key: "route", label: "Route", placeholder: "e.g. PNQ → DEL" },
              ].map((field) => (
                <label key={field.key} className="block min-w-0 space-y-1">
                  <span className="block text-xs font-semibold text-text-label">{field.label}</span>
                  <input
                    type={field.key === "travelDate" ? "date" : "text"}
                    value={claimDetails[field.key as keyof typeof claimDetails]}
                    onChange={(event) =>
                      setClaimDetails((prev) => ({
                        ...prev,
                        [field.key]: event.target.value,
                      }))
                    }
                    placeholder={field.placeholder}
                    className="min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block min-w-0 space-y-1">
                <span className="block text-xs font-semibold text-text-label">
                  PIR / complaint ref (optional)
                </span>
                <input
                  type="text"
                  value={claimDetails.pirOrRef}
                  onChange={(event) =>
                    setClaimDetails((prev) => ({ ...prev, pirOrRef: event.target.value }))
                  }
                  placeholder="e.g. PIR-PNQ-441"
                  className="min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
              </label>
              <label className="block min-w-0 space-y-1">
                <span className="block text-xs font-semibold text-text-label">
                  Extra details (optional)
                </span>
                <input
                  type="text"
                  value={claimDetails.extraNotes}
                  onChange={(event) =>
                    setClaimDetails((prev) => ({ ...prev, extraNotes: event.target.value }))
                  }
                  placeholder="e.g. Delay duration, damaged item notes"
                  className="min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
              </label>
            </div>

            <textarea
              readOnly
              rows={12}
              aria-label="Generated complaint letter preview"
              value={claimLetter.body}
              className="w-full rounded-xl border border-border-subtle bg-surface p-3 font-mono text-xs leading-relaxed text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="primary" size="sm" onClick={handleCopyLetter}>
                {letterCopied ? "Copied letter" : "Copy letter"}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleDownloadLetter}>
                Download .txt
              </Button>
              <a
                href={AIRSEWA_PORTAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-accent hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Open AirSewa
                <ExternalLinkIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          </CardContent>
        ) : null}
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <CardTitle>Airline on-time performance (historical reference)</CardTitle>
              <CardDescription>
                Daily DGCA India figures aggregated under {DGCA_OTP_SUMMARY.licence} for{" "}
                {DGCA_OTP_SUMMARY.data_period[0]} to {DGCA_OTP_SUMMARY.data_period[1]}. Historical
                estimate only — never a promise for your flight.
              </CardDescription>
            </div>
            <Badge variant="neutral">Axis: 40%–100%</Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {DGCA_OTP_SUMMARY.airlines.map((carrier) => (
              <div
                key={carrier.airline}
                className="min-w-0 space-y-3 rounded-xl border border-border-subtle bg-surface p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-navy-brand">{carrier.airline}</h3>
                    <p className="text-xs text-text-muted">
                      12-month avg:{" "}
                      <span className="font-mono font-semibold text-text-primary tabular-nums">
                        {carrier.mean_otp_12m.toFixed(1)}%
                      </span>
                    </p>
                  </div>
                  <span className="font-mono text-xs text-text-muted tabular-nums">
                    {carrier.overall_days.toLocaleString("en-IN")} days logged
                  </span>
                </div>

                <div className="space-y-1">
                  <div
                    className="flex items-end gap-1.5 pt-2"
                    role="img"
                    aria-label={`${carrier.airline} 6-month on-time performance from ${carrier.trend_6m.map((p) => `${p.month} ${p.otp_pct}%`).join(", ")}`}
                  >
                    {carrier.trend_6m.map((pt) => {
                      const scaledPct = Math.max(4, Math.min(100, ((pt.otp_pct - 40) / 60) * 100));
                      const isLowSample = pt.days < 10;
                      return (
                        <div
                          key={pt.month}
                          className="flex min-w-0 flex-1 flex-col items-center gap-1"
                        >
                          <span
                            className={[
                              "font-mono text-[10px] tabular-nums",
                              isLowSample ? "font-semibold text-amber-brand" : "text-text-muted",
                            ].join(" ")}
                          >
                            {pt.otp_pct.toFixed(0)}%{isLowSample ? "*" : ""}
                          </span>
                          <div className="flex h-16 w-full items-end rounded-sm bg-surface-elevated">
                            <div
                              className={[
                                "w-full rounded-sm",
                                isLowSample
                                  ? "border border-dashed border-amber-brand/80 bg-amber-brand/60"
                                  : "bg-accent",
                              ].join(" ")}
                              style={{ height: `${scaledPct}%` }}
                              title={`${pt.month}: ${pt.otp_pct}% (${pt.days} day${pt.days === 1 ? "" : "s"} reported${isLowSample ? " — low sample" : ""})`}
                            />
                          </div>
                          <span className="font-mono text-[10px] text-text-muted tabular-nums">
                            {pt.month.slice(5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {carrier.trend_6m.some((pt) => pt.days < 10) ? (
                  <p className="inline-flex items-center gap-1.5 rounded-lg border border-amber-brand/40 bg-amber-soft px-2.5 py-1 text-[11px] font-medium text-text-primary">
                    <span>* Low sample ({carrier.days_reported_latest}d):</span>
                    <span className="font-normal text-text-muted">
                      {carrier.trend_6m[carrier.trend_6m.length - 1]?.month} reflects only{" "}
                      {carrier.days_reported_latest} reported day
                      {carrier.days_reported_latest === 1 ? "" : "s"}; rely on the 12-month average.
                    </span>
                  </p>
                ) : (
                  <p className="text-[11px] text-text-muted">
                    Latest bar ({carrier.trend_6m[carrier.trend_6m.length - 1]?.month}) reflects{" "}
                    {carrier.days_reported_latest} reported days.
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-muted">
            <span>
              Source:{" "}
              <a
                href={DGCA_OTP_SUMMARY.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {DGCA_OTP_SUMMARY.publisher}
              </a>{" "}
              ({DGCA_OTP_SUMMARY.licence}). Defunct/merged carriers excluded.
            </span>
            <span className="font-mono tabular-nums">
              Fetched: {DGCA_OTP_SUMMARY.fetched_at.slice(0, 10)}
            </span>
          </div>
        </CardContent>
      </Card>

      <p
        role="note"
        className="rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 text-xs leading-relaxed text-text-muted"
      >
        <strong className="text-text-primary">Reference disclaimer:</strong> Airline policies, DGCA
        circulars, and statutory tariffs can change. Items marked{" "}
        <strong className="text-text-primary">Needs verification</strong> or{" "}
        <strong className="text-text-primary">Unknown</strong> reflect gaps or unverified claims in
        the source record and must be confirmed directly with your airline or the linked official
        portal. Safar Go provides travel reference guidance, not legal advice.
      </p>
    </div>
  );
}
