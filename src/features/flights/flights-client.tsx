"use client";

import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, ClipboardList, ExternalLink, Plane } from "lucide-react";
import {
  evaluateFlightRights,
  type FlightIncident,
  type FlightScope,
  type NoticeWindow,
} from "@/lib/flights/rules";
import { DGCA_OTP_SUMMARY, FLIGHTS_OFFICIAL } from "@/lib/official-data/loader";
import { AdviceDisclaimer, OfficialSourceBar } from "@/components/ui/official-source-bar";
import { RuleSearchBar } from "@/components/ui/rule-search-bar";

const INCIDENTS: Array<{ id: FlightIncident; label: string }> = [
  { id: "denied_boarding", label: "Denied boarding" },
  { id: "cancellation", label: "Cancellation" },
  { id: "delay", label: "Delay" },
  { id: "downgrade", label: "Downgrade" },
  { id: "refund", label: "Refund / 48h look-in" },
  { id: "baggage", label: "Lost / damaged baggage" },
];

const NOTICE_OPTIONS: Record<FlightIncident, Array<{ id: NoticeWindow; label: string }>> = {
  denied_boarding: [
    { id: "alt_within_1h", label: "Alternate flight within 1 hour" },
    { id: "alt_1h_to_24h", label: "Alternate flight in 1–24 hours" },
    { id: "alt_gt_24h", label: "Alternate flight after 24 hours" },
    { id: "passenger_declines_alt", label: "I do not want the alternate flight" },
  ],
  cancellation: [
    { id: "lt_24h", label: "Less than 24 hours notice / missed connection" },
    { id: "24h_to_2w", label: "24 hours to 2 weeks notice" },
    { id: "gt_2w", label: "More than 2 weeks notice" },
  ],
  delay: [
    { id: "delay_2h_to_6h", label: "2 to 6 hours delay" },
    { id: "delay_gt_6h", label: "More than 6 hours (daytime)" },
    { id: "delay_gt_6h_night", label: "More than 6 hours (dep 20:00–03:00)" },
    { id: "delay_gt_24h", label: "More than 24 hours delay" },
  ],
  downgrade: [{ id: "lt_24h", label: "Involuntary downgrade at check-in / gate" }],
  refund: [
    { id: "card_refund", label: "Paid by credit card" },
    { id: "cash_refund", label: "Paid by cash" },
    { id: "agent_refund", label: "Booked via travel agent / portal" },
    { id: "lookin_48h", label: "48-hour look-in cancellation/amendment" },
    { id: "name_error_24h", label: "Spelling error reported within 24h" },
  ],
  baggage: [{ id: "bag_lost_or_damaged", label: "Checked bag lost, delayed, or damaged" }],
};

export function FlightsClient() {
  const [incident, setIncident] = useState<FlightIncident>("cancellation");
  const [scope, setScope] = useState<FlightScope>("domestic");
  const [notice, setNotice] = useState<NoticeWindow>("lt_24h");
  const [blockTimeHours, setBlockTimeHours] = useState(2.5);
  const [distanceKm, setDistanceKm] = useState(2000);
  const [extraordinary, setExtraordinary] = useState(false);
  const [contactProvided, setContactProvided] = useState(true);

  function handleIncidentChange(next: FlightIncident) {
    setIncident(next);
    setNotice(NOTICE_OPTIONS[next][0]!.id);
  }

  const result = useMemo(
    () =>
      evaluateFlightRights({
        incident,
        scope,
        notice,
        blockTimeHours,
        distanceKm,
        extraordinaryCircumstance: extraordinary,
        contactDetailsProvided: contactProvided,
      }),
    [incident, scope, notice, blockTimeHours, distanceKm, extraordinary, contactProvided]
  );

  const fetchedAt =
    incident === "refund"
      ? FLIGHTS_OFFICIAL.source_meta.dgca_m2.fetched_at
      : incident === "baggage" && scope === "international"
        ? FLIGHTS_OFFICIAL.source_meta.montreal_convention.fetched_at
        : FLIGHTS_OFFICIAL.source_meta.dgca_m4.fetched_at;

  return (
    <div className="mx-auto max-w-[960px] space-y-6 px-4 py-8 lg:px-8">
      <header className="rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border border-[var(--accent)]/40 bg-[var(--accent)]/12 text-[var(--accent)]">
            <Plane className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-heading text-[36px] font-semibold leading-tight text-[var(--text)]">
              Flight Disruption &amp; Baggage Rights
            </h1>
            <p className="mt-1 text-[16px] text-[var(--muted)]">
              Official DGCA CAR Section 3, Series M (Parts II &amp; IV) decision helper across India
              plus real historical DGCA airline On Time Performance (OTP) estimates.
            </p>
          </div>
        </div>
      </header>

      <RuleSearchBar placeholder="Search DGCA rules (e.g. flight cancelled 4 hours before, 48-hour look-in)…" />

      <section className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="space-y-2">
          <p className="text-[14px] font-medium text-[var(--muted)]">What happened?</p>
          <div className="flex flex-wrap gap-2">
            {INCIDENTS.map((item) => {
              const active = incident === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleIncidentChange(item.id)}
                  className={`min-h-[44px] cursor-pointer rounded-full border px-4 py-2 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "border-[var(--hairline-strong)] bg-[var(--surface-raised)] text-[var(--text)] hover:bg-[#27303E]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[14px] font-medium text-[var(--muted)]">Flight type</span>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as FlightScope)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)]"
            >
              <option value="domestic">Domestic (within India)</option>
              <option value="international">International (to/from India)</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[14px] font-medium text-[var(--muted)]">
              Notice given / situation
            </span>
            <select
              value={notice}
              onChange={(e) => setNotice(e.target.value as NoticeWindow)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)]"
            >
              {NOTICE_OPTIONS[incident].map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {(incident === "cancellation" || incident === "delay") && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="text-[14px] font-medium text-[var(--muted)]">
                Block time (hours)
              </span>
              <input
                type="number"
                min={0.5}
                max={20}
                step={0.5}
                value={blockTimeHours}
                onChange={(e) => setBlockTimeHours(Number(e.target.value) || 1)}
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] tabular-nums text-[var(--text)]"
              />
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 self-end rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/50 px-3 py-2 text-[14px] text-[var(--text)]">
              <input
                type="checkbox"
                checked={extraordinary}
                onChange={(e) => setExtraordinary(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Weather / ATC / force majeure
            </label>

            {incident === "cancellation" && (
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 self-end rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/50 px-3 py-2 text-[14px] text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={contactProvided}
                  onChange={(e) => setContactProvided(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Contact info given at booking
              </label>
            )}
          </div>
        )}

        {incident === "downgrade" && scope === "international" && (
          <label className="block max-w-[280px] space-y-1.5">
            <span className="text-[14px] font-medium text-[var(--muted)]">Flight distance (km)</span>
            <input
              type="number"
              min={100}
              max={20000}
              step={100}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value) || 1000)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] tabular-nums text-[var(--text)]"
            />
          </label>
        )}
      </section>

      <article className="space-y-5 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="space-y-2">
          <h2 className="font-heading text-[28px] font-semibold text-[var(--text)]">
            {result.title}
          </h2>
          <p className="text-[16px] text-[var(--text)]">{result.entitlement}</p>
          <p className="rounded-[10px] border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-4 py-3 text-[15px] font-medium text-[var(--accent)]">
            {result.compensationRule}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
              <ClipboardList className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Evidence to keep
            </h3>
            <ul className="space-y-1.5 text-[14px] text-[var(--muted)]">
              {result.evidenceToKeep.map((e) => (
                <li key={e} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--verified)]" aria-hidden="true" />
                  <span>{e}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
              <AlertCircle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Complaint steps
            </h3>
            <ol className="list-decimal space-y-1.5 pl-5 text-[14px] text-[var(--muted)]">
              {result.complaintSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        </div>

        {result.exceptions.length > 0 && (
          <ul className="space-y-1 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface-raised)]/40 p-4 text-[13px] text-[var(--muted)]">
            {result.exceptions.map((ex) => (
              <li key={ex}>• {ex}</li>
            ))}
          </ul>
        )}

        <OfficialSourceBar
          status={result.status}
          sourceUrl={result.sourceUrl}
          sourceLabel={result.citation}
          checkedAt={fetchedAt}
          staleAfterDays={30}
        />
      </article>

      <section className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-heading text-[24px] font-semibold text-[var(--text)]">
              All-India DGCA Airline On-Time Performance (Model 3)
            </h2>
            <p className="mt-1 text-[14px] text-[var(--muted)]">
              Data period:{" "}
              <strong className="tabular-nums text-[var(--text)]">
                {DGCA_OTP_SUMMARY.data_period[0]} → {DGCA_OTP_SUMMARY.data_period[1]}
              </strong>{" "}
              · Historical estimate only, never a promise for a specific flight.
            </p>
          </div>
          <span className="rounded-full border border-[var(--verified)]/40 bg-[var(--verified)]/12 px-3 py-1 text-[12px] font-medium tabular-nums text-[var(--verified)]">
            Ridge MAE {DGCA_OTP_SUMMARY.model_eval.best_candidate_mae} pp (beats baseline{" "}
            {DGCA_OTP_SUMMARY.model_eval.best_baseline_mae} pp)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DGCA_OTP_SUMMARY.airlines.map((a) => (
            <article
              key={a.airline}
              className="space-y-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[var(--text)]">{a.airline}</h3>
                <span className="text-[11px] font-medium text-[var(--muted)]">
                  {a.active_recently ? "Active" : "No recent data"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[26px] font-semibold tabular-nums text-[var(--accent)]">
                  {a.mean_otp_12m.toFixed(1)}%
                </span>
                <span className="text-[12px] tabular-nums text-[var(--muted)]">
                  Latest ({a.latest_month.slice(0, 7)}): {a.latest_otp_pct.toFixed(1)}%
                </span>
              </div>
              <div className="flex h-10 items-end gap-1" aria-hidden="true">
                {a.trend_6m.map((m) => (
                  <div
                    key={m.month}
                    title={`${m.month}: ${m.otp_pct}% (${m.days}d)`}
                    className="flex-1 rounded-t bg-[var(--accent)]/60"
                    style={{ height: `${Math.max(12, Math.min(100, m.otp_pct))}%` }}
                  />
                ))}
              </div>
              <p className="text-[11px] tabular-nums text-[var(--muted)]">
                {a.overall_days} daily reports · last 6 reported months
              </p>
            </article>
          ))}
        </div>

        <OfficialSourceBar
          status="verified_official"
          sourceUrl={DGCA_OTP_SUMMARY.source_url}
          sourceLabel={DGCA_OTP_SUMMARY.publisher}
          checkedAt={DGCA_OTP_SUMMARY.fetched_at}
          staleAfterDays={30}
          note={`Licence: ${DGCA_OTP_SUMMARY.licence}. Evaluated strictly on the latest 12 months vs last-month and YoY baselines.`}
        />
      </section>

      <section className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <h2 className="font-heading text-[24px] font-semibold text-[var(--text)]">
          Live flight status API comparison (not subscribed)
        </h2>
        <p className="text-[14px] text-[var(--muted)]">
          Research snapshot only — Travelerly does not connect a live flight tracking API yet.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[var(--hairline)] text-[var(--muted)]">
                <th className="py-2 pr-4 font-medium">Provider</th>
                <th className="py-2 pr-4 font-medium">Free tier</th>
                <th className="py-2 pr-4 font-medium">Paid plans</th>
                <th className="py-2 font-medium">Terms note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)] text-[var(--text)]">
              {FLIGHTS_OFFICIAL.api_comparison.map((api) => (
                <tr key={api.provider}>
                  <td className="py-3 pr-4 font-medium">
                    <a
                      href={api.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent)] underline"
                    >
                      {api.provider}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </td>
                  <td className="py-3 pr-4 text-[var(--muted)]">{api.free_tier}</td>
                  <td className="py-3 pr-4 text-[var(--muted)]">{api.paid_tiers}</td>
                  <td className="py-3 text-[var(--muted)]">{api.terms_note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AdviceDisclaimer topic="legal" />
    </div>
  );
}
