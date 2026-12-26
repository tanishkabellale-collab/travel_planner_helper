"use client";

import { useState } from "react";
import { CheckSquare, ExternalLink, FileText, Globe, MapPinned } from "lucide-react";
import {
  CURATED_VISAS,
  INDIA_EVISA_FEES,
  MEA_OUTBOUND,
  PASSPORT_INDEX,
  lookupVisaChecklist,
} from "@/lib/official-data/loader";
import { AdviceDisclaimer, OfficialSourceBar } from "@/components/ui/official-source-bar";
import { RuleSearchBar } from "@/components/ui/rule-search-bar";

type Mode = "outbound" | "inbound" | "domestic" | "global";
type Purpose = "tourism" | "business" | "medical";

const OUTBOUND_OPTIONS = Array.from(
  new Set([
    ...CURATED_VISAS.filter((c) => c.passport === "India").map((c) => c.destination),
    ...MEA_OUTBOUND.map((m) => m.destination),
    ...Object.keys(PASSPORT_INDEX.matrix["India"] || {}),
  ])
).sort((a, b) => a.localeCompare(b));

const INBOUND_OPTIONS = INDIA_EVISA_FEES.map((r) => r.passport).sort((a, b) => a.localeCompare(b));
const DOMESTIC_OPTIONS = CURATED_VISAS.filter((c) => c.passport === "India (Domestic)").map(
  (c) => c.destination
);

export function VisaCheckerClient() {
  const [mode, setMode] = useState<Mode>("outbound");
  const [fromPassport, setFromPassport] = useState("India");
  const [country, setCountry] = useState("United Kingdom");
  const [purpose, setPurpose] = useState<Purpose>("tourism");
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const options =
    mode === "outbound"
      ? OUTBOUND_OPTIONS
      : mode === "inbound"
        ? INBOUND_OPTIONS
        : mode === "domestic"
          ? DOMESTIC_OPTIONS
          : Object.keys(PASSPORT_INDEX.matrix[fromPassport] || {}).sort((a, b) => a.localeCompare(b));

  function handleModeChange(next: Mode) {
    setMode(next);
    setCheckedItems({});
    if (next === "outbound") setCountry("United Kingdom");
    if (next === "inbound") setCountry("United Kingdom (UK)");
    if (next === "domestic") setCountry("Nagaland");
    if (next === "global") {
      setFromPassport("United States");
      setCountry("India");
    }
  }

  const result = lookupVisaChecklist(mode, country, purpose, fromPassport);

  const selectedLabel = mode === "inbound" ? "Your passport" : "Destination";

  return (
    <div className="mx-auto max-w-[960px] space-y-6 px-4 py-8 lg:px-8">
      <header className="rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border border-[var(--accent)]/40 bg-[var(--accent)]/12 text-[var(--accent)]">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-heading text-[36px] font-semibold leading-tight text-[var(--text)]">
              Visa, Entry &amp; Permits Checklist
            </h1>
            <p className="mt-1 text-[16px] text-[var(--muted)]">
              Official MEA (122 countries), MHA India e-Visa PDFs (172 nationalities), GOV.UK,
              Singapore ICA, Indian ILP portals, plus MIT Passport Index (199 × 199 fallback).
            </p>
          </div>
        </div>
      </header>

      <RuleSearchBar placeholder="Search visa, ILP, or entry rules (e.g. UK visitor visa fee, Singapore VFTF)…" />

      <section
        aria-label="Filter visa requirements"
        className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6"
      >
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Travel direction">
          {(
            [
              ["outbound", "Indian passport abroad", Globe],
              ["inbound", "Foreign visitor → India (e-Visa)", FileText],
              ["domestic", "All-India Permits (ILP)", MapPinned],
              ["global", "Any passport (MIT index)", Globe],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleModeChange(id)}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border-[var(--hairline-strong)] bg-[var(--surface-raised)] text-[var(--text)] hover:bg-[#27303E]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        <div className={`grid grid-cols-1 gap-4 ${mode === "global" ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          {mode === "global" && (
            <label className="block space-y-1.5">
              <span className="text-[14px] font-medium text-[var(--muted)]">From passport</span>
              <select
                value={fromPassport}
                onChange={(e) => {
                  const next = e.target.value;
                  setFromPassport(next);
                  const dests = Object.keys(PASSPORT_INDEX.matrix[next] || {});
                  if (!dests.includes(country) && dests[0]) setCountry(dests[0]);
                }}
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                {PASSPORT_INDEX.passports.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block space-y-1.5">
            <span className="text-[14px] font-medium text-[var(--muted)]">{selectedLabel}</span>
            <select
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setCheckedItems({});
              }}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              {options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[14px] font-medium text-[var(--muted)]">Purpose</span>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as Purpose)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <option value="tourism">Tourism / Short visit</option>
              <option value="business">Business</option>
              <option value="medical">Medical treatment</option>
            </select>
          </label>
        </div>
      </section>

      {result ? (
        <article className="space-y-5 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
          <div className="space-y-1">
            <h2 className="font-heading text-[28px] font-semibold text-[var(--text)]">
              {result.passport} → {result.destination}
            </h2>
            <p className="text-[16px] text-[var(--accent)]">{result.summary}</p>
          </div>

          <dl className="grid grid-cols-1 gap-4 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-[13px] font-medium text-[var(--muted)]">Stay limit / timing</dt>
              <dd className="mt-1 text-[15px] text-[var(--text)]">{result.stayLimit}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-[var(--muted)]">Official fee</dt>
              <dd className="mt-1 text-[15px] tabular-nums text-[var(--text)]">
                {result.feeDisplay}
              </dd>
            </div>
          </dl>

          <div className="space-y-2">
            <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[var(--text)]">
              <CheckSquare className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Checklist (stored only in your browser view)
            </h3>
            <ul className="space-y-2">
              {result.documents.map((doc, idx) => {
                const key = `${result.id}-${idx}`;
                const done = !!checkedItems[key];
                return (
                  <li key={key}>
                    <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/50 px-3 py-2.5 text-[15px] text-[var(--text)] hover:border-[var(--hairline-strong)]">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={(e) =>
                          setCheckedItems((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="mt-1 h-4 w-4 accent-[var(--accent)]"
                      />
                      <span className={done ? "line-through text-[var(--muted)]" : ""}>{doc}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--surface-raised)]/50 p-4">
            <h3 className="text-[14px] font-semibold text-[var(--text)]">Official remarks</h3>
            <p className="mt-1 text-[14px] leading-relaxed text-[var(--muted)]">{result.notes}</p>
          </div>

          <OfficialSourceBar
            status={result.status}
            sourceUrl={result.sourceUrl}
            sourceLabel={result.sourceLabel}
            checkedAt={result.checkedAt}
            staleAfterDays={30}
            note={
              result.secondarySourceUrl
                ? `Cross-check portal: ${result.secondarySourceUrl}`
                : undefined
            }
          />
        </article>
      ) : (
        <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-8 text-center">
          <p className="text-[16px] text-[var(--text)]">
            No official record matched <strong>{country}</strong>.
          </p>
          <p className="mt-2 text-[14px] text-[var(--muted)]">
            Check directly on{" "}
            <a
              href="https://www.mea.gov.in/vffin"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--accent)] underline"
            >
              MEA Visa Facility <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>{" "}
            or{" "}
            <a
              href="https://indianvisaonline.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--accent)] underline"
            >
              Indian Visa Online <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            .
          </p>
        </div>
      )}

      <AdviceDisclaimer topic="legal or immigration" />
    </div>
  );
}
