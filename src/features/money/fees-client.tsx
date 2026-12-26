"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Calculator, Globe2, Landmark, Receipt, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAYMENTS_OFFICIAL } from "@/lib/official-data/loader";
import {
  AdviceDisclaimer,
  OfficialSourceBar,
  type OfficialStatus,
} from "@/components/ui/official-source-bar";

interface LiveFxData {
  date: string;
  provider: string;
  provider_url: string;
  attribution: string;
  rates_inr_per_unit: Record<string, number>;
}

export function FeesClient() {
  const [selectedBankId, setSelectedBankId] = useState("hdfc-debit-standard");
  const [foreignAmount, setForeignAmount] = useState(100);
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [userRate, setUserRate] = useState("");
  const [rateDate, setRateDate] = useState("");
  const [liveFx, setLiveFx] = useState<LiveFxData | null>(null);
  const [fxLoading, setFxLoading] = useState(false);
  const [fxError, setFxError] = useState<string | null>(null);
  const [isAtmWithdrawal, setIsAtmWithdrawal] = useState(false);
  const [useDcc, setUseDcc] = useState(false);
  const [customMarkupPct, setCustomMarkupPct] = useState("3.5");
  const [customFlatInr, setCustomFlatInr] = useState("0");

  const fetchLiveFx = useCallback(async (signal?: AbortSignal) => {
    setFxLoading(true);
    setFxError(null);
    try {
      const r = await fetch("/api/fx", { signal });
      if (!r.ok) throw new Error("unavailable");
      const data = (await r.json()) as LiveFxData;
      setLiveFx(data);
      setRateDate(data.date);
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      setFxError("Live rate unavailable right now — enter a rate manually from your bank.");
    } finally {
      setFxLoading(false);
    }
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    const t = setTimeout(() => void fetchLiveFx(ac.signal), 0);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [fetchLiveFx]);

  const effectiveRate = useMemo(() => {
    if (userRate && Number(userRate) > 0) return Number(userRate);
    return liveFx?.rates_inr_per_unit[currencyCode] ?? null;
  }, [userRate, liveFx, currencyCode]);

  const selectedBank = useMemo(
    () => PAYMENTS_OFFICIAL.bank_charges.find((b) => b.id === selectedBankId) ?? null,
    [selectedBankId]
  );

  const calc = useMemo(() => {
    const amt = Number.isFinite(foreignAmount) && foreignAmount > 0 ? foreignAmount : 0;
    const rate = effectiveRate;
    if (!rate || !Number.isFinite(rate) || rate <= 0) {
      return null;
    }
    const baseInr = amt * rate;
    const markupPct =
      selectedBank && selectedBank.forex_markup_pct !== null
        ? useDcc && selectedBank.dcc_markup_pct !== null
          ? selectedBank.dcc_markup_pct
          : selectedBank.forex_markup_pct
        : Number(customMarkupPct) || 0;
    const flatInr =
      isAtmWithdrawal && selectedBank && selectedBank.intl_atm_withdrawal_flat_inr !== null
        ? selectedBank.intl_atm_withdrawal_flat_inr
        : isAtmWithdrawal
          ? Number(customFlatInr) || 0
          : 0;
    const feeBeforeGst = (baseInr * markupPct) / 100 + flatInr;
    return {
      rate,
      baseInr,
      markupPct,
      flatInr,
      feeBeforeGst,
      totalBeforeGst: baseInr + feeBeforeGst,
    };
  }, [foreignAmount, effectiveRate, selectedBank, useDcc, isAtmWithdrawal, customMarkupPct, customFlatInr]);

  return (
    <div className="mx-auto max-w-[960px] space-y-6 px-4 py-8 lg:px-8">
      <header className="rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border border-[var(--accent)]/40 bg-[var(--accent)]/12 text-[var(--accent)]">
            <Receipt className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-heading text-[36px] font-semibold leading-tight text-[var(--text)]">
              Payments, Forex &amp; Card Fees
            </h1>
            <p className="mt-1 text-[16px] text-[var(--muted)]">
              Converter &amp; fee calculator built from official RBI LRS directions and fetched
              HDFC / ICICI schedules of charges — zero sponsored rates.
            </p>
          </div>
        </div>
      </header>

      {/* DCC Warning */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-[16px] border border-[var(--pending)]/40 bg-[var(--pending)]/10 p-4 text-[15px] text-[var(--text)]"
      >
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--pending)]" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-[var(--pending)]">Dynamic Currency Conversion (DCC) warning:</strong>{" "}
          When paying abroad, always check whether the terminal offers to charge in INR instead of
          local currency. Official bank schedules differ sharply — HDFC lists{" "}
          <strong className="tabular-nums">1% + taxes</strong> DCC markup (Mar 2025 PDF), while
          ICICI lists <strong className="tabular-nums">3.50% + GST</strong> (w.e.f. 21 Jun 2026),
          on top of the merchant&apos;s own exchange rate.
        </p>
      </div>

      {/* Converter + Fee Calculator */}
      <section className="space-y-5 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-heading text-[26px] font-semibold text-[var(--text)]">
            <Calculator className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            Currency converter &amp; fee estimate
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {liveFx ? (
              <span className="rounded-full border border-[var(--verified)]/40 bg-[var(--verified)]/12 px-3 py-1 text-[12px] font-medium text-[var(--verified)]">
                Live ECB rate · {liveFx.date}
              </span>
            ) : (
              <span className="rounded-full border border-[var(--unknown)]/40 bg-[var(--unknown)]/12 px-3 py-1 text-[12px] font-medium text-[var(--unknown)]">
                {fxLoading ? "Fetching live rate…" : "Manual rate mode"}
              </span>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => void fetchLiveFx()} disabled={fxLoading}>
              <RefreshCw className={`h-3.5 w-3.5 ${fxLoading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </Button>
          </div>
        </div>

        <p className="text-[14px] text-[var(--muted)]">
          {liveFx ? (
            <>
              Live reference rate via{" "}
              <a href={liveFx.provider_url} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] underline">
                {liveFx.attribution}
              </a>{" "}
              (indicative mid-market rate; your bank/card network sets settlement rates). FBIL commercial reuse requires a licence.
            </>
          ) : (
            fxError || PAYMENTS_OFFICIAL.reference_rates.note
          )}
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block space-y-1.5">
            <span className="text-[14px] font-medium text-[var(--muted)]">Amount</span>
            <input
              type="number"
              min={1}
              step="any"
              value={foreignAmount}
              onChange={(e) => setForeignAmount(Number(e.target.value) || 0)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] tabular-nums text-[var(--text)]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[14px] font-medium text-[var(--muted)]">Currency</span>
            <select
              value={currencyCode}
              onChange={(e) => {
                setCurrencyCode(e.target.value);
                setUserRate("");
              }}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)]"
            >
              {["USD", "EUR", "GBP", "JPY", "SGD", "AED", "AUD", "CAD", "CHF", "THB"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[14px] font-medium text-[var(--muted)]">
              INR per 1 {currencyCode} {liveFx?.rates_inr_per_unit[currencyCode] && !userRate ? "(live)" : "(override)"}
            </span>
            <input
              type="number"
              min={0}
              step="any"
              placeholder={
                liveFx?.rates_inr_per_unit[currencyCode]
                  ? String(liveFx.rates_inr_per_unit[currencyCode])
                  : "Enter bank/FX rate"
              }
              value={userRate}
              onChange={(e) => setUserRate(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] tabular-nums text-[var(--text)]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[14px] font-medium text-[var(--muted)]">Rate date</span>
            <input
              type="date"
              value={rateDate}
              onChange={(e) => setRateDate(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5 sm:col-span-1">
            <span className="text-[14px] font-medium text-[var(--muted)]">Card / fee schedule</span>
            <select
              value={selectedBankId}
              onChange={(e) => setSelectedBankId(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)]"
            >
              {PAYMENTS_OFFICIAL.bank_charges.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bank} ({b.status === "verified_official" ? "Verified" : "Unknown"})
                </option>
              ))}
              <option value="custom">Custom (enter your own fees)</option>
            </select>
          </label>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 self-end rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/50 px-3 py-2 text-[14px] text-[var(--text)]">
            <input
              type="checkbox"
              checked={isAtmWithdrawal}
              onChange={(e) => setIsAtmWithdrawal(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            International ATM withdrawal
          </label>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 self-end rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/50 px-3 py-2 text-[14px] text-[var(--text)]">
            <input
              type="checkbox"
              checked={useDcc}
              onChange={(e) => setUseDcc(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            Charged in INR abroad (DCC)
          </label>
        </div>

        {(selectedBankId === "custom" || selectedBank?.status === "unknown") && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-[14px] font-medium text-[var(--muted)]">
                Your card markup (%)
              </span>
              <input
                type="number"
                min={0}
                step="0.1"
                value={customMarkupPct}
                onChange={(e) => setCustomMarkupPct(e.target.value)}
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] tabular-nums text-[var(--text)]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[14px] font-medium text-[var(--muted)]">
                Flat ATM fee (INR)
              </span>
              <input
                type="number"
                min={0}
                step="1"
                value={customFlatInr}
                onChange={(e) => setCustomFlatInr(e.target.value)}
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] tabular-nums text-[var(--text)]"
              />
            </label>
          </div>
        )}

        {calc ? (
          <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-[var(--accent)]/35 bg-[var(--bg)]/80 p-4 sm:grid-cols-3">
            <div>
              <p className="text-[13px] text-[var(--muted)]">
                Base amount ({rateDate ? `rate date ${rateDate}` : "date not entered"})
              </p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[var(--text)]">
                ₹{calc.baseInr.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-[13px] text-[var(--muted)]">
                Estimated bank fee ({calc.markupPct}% + ₹{calc.flatInr}, excl. GST)
              </p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[var(--pending)]">
                ₹{calc.feeBeforeGst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-[13px] text-[var(--muted)]">Total before GST &amp; ATM operator fee</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[var(--accent)]">
                ₹{calc.totalBeforeGst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4 text-[14px] text-[var(--muted)]">
            Enter a current INR exchange rate from your bank or FBIL above to calculate an estimate.
            Travelerly intentionally leaves live FX rates blank rather than showing a stale or
            invented number.
          </div>
        )}
      </section>

      {/* Bank schedules table */}
      <section className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <h2 className="flex items-center gap-2 font-heading text-[26px] font-semibold text-[var(--text)]">
          <Landmark className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          Official bank debit card schedules
        </h2>
        <div className="space-y-4">
          {PAYMENTS_OFFICIAL.bank_charges.map((b) => (
            <article
              key={b.id}
              className="space-y-3 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[18px] font-semibold text-[var(--text)]">
                  {b.bank} — <span className="font-normal text-[var(--muted)]">{b.product}</span>
                </h3>
                <span className="text-[12px] text-[var(--muted)] tabular-nums">
                  Published: {b.published_date || "Unknown"}
                </span>
              </div>
              <dl className="grid grid-cols-1 gap-3 text-[14px] sm:grid-cols-3">
                <div>
                  <dt className="text-[var(--muted)]">Forex markup</dt>
                  <dd className="font-medium tabular-nums text-[var(--text)]">
                    {b.forex_markup_pct !== null ? `${b.forex_markup_pct}% + taxes` : "Unknown"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--muted)]">Intl ATM cash withdrawal</dt>
                  <dd className="font-medium text-[var(--text)]">
                    {b.intl_atm_withdrawal_flat_inr !== null
                      ? `₹${b.intl_atm_withdrawal_flat_inr} + ${b.forex_markup_pct}%`
                      : "Unknown"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--muted)]">DCC markup</dt>
                  <dd className="font-medium tabular-nums text-[var(--text)]">
                    {b.dcc_markup_pct !== null ? `${b.dcc_markup_pct}% + taxes` : "Unknown"}
                  </dd>
                </div>
              </dl>
              <p className="text-[13px] text-[var(--muted)]">{b.markup_note}</p>
              <OfficialSourceBar
                status={b.status as OfficialStatus}
                sourceUrl={b.source_url}
                sourceLabel={b.publisher}
                checkedAt={b.fetched_at}
                staleAfterDays={30}
              />
            </article>
          ))}
        </div>
      </section>

      {/* RBI LRS & TCS */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article className="space-y-3 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-5">
          <h2 className="font-heading text-[24px] font-semibold text-[var(--text)]">
            RBI LRS Limit
          </h2>
          <p className="text-[28px] font-semibold tabular-nums text-[var(--accent)]">
            USD {PAYMENTS_OFFICIAL.lrs.annual_limit_usd.toLocaleString("en-US")} / FY
          </p>
          <p className="text-[14px] leading-relaxed text-[var(--muted)]">
            {PAYMENTS_OFFICIAL.lrs.private_visits_note}
          </p>
          <OfficialSourceBar
            status={PAYMENTS_OFFICIAL.lrs.status as OfficialStatus}
            sourceUrl={PAYMENTS_OFFICIAL.lrs.source_url}
            sourceLabel={PAYMENTS_OFFICIAL.lrs.citation}
            checkedAt={PAYMENTS_OFFICIAL.lrs.fetched_at}
            staleAfterDays={30}
          />
        </article>

        <article className="space-y-3 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-5">
          <h2 className="font-heading text-[24px] font-semibold text-[var(--text)]">
            TCS on Foreign Remittances
          </h2>
          <p className="text-[18px] font-semibold text-[var(--pending)]">
            Threshold: Unknown (needs verification)
          </p>
          <p className="text-[14px] leading-relaxed text-[var(--muted)]">
            {PAYMENTS_OFFICIAL.tcs.note}
          </p>
          <OfficialSourceBar
            status={PAYMENTS_OFFICIAL.tcs.status as OfficialStatus}
            sourceUrl={PAYMENTS_OFFICIAL.tcs.source_url}
            sourceLabel={PAYMENTS_OFFICIAL.tcs.publisher}
            checkedAt={PAYMENTS_OFFICIAL.tcs.fetched_at}
            staleAfterDays={30}
          />
        </article>
      </section>

      {/* UPI International */}
      <section className="space-y-3 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <h2 className="flex items-center gap-2 font-heading text-[24px] font-semibold text-[var(--text)]">
          <Globe2 className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          UPI International countries
        </h2>
        <p className="text-[14px] leading-relaxed text-[var(--muted)]">
          {PAYMENTS_OFFICIAL.upi_global.note}
        </p>
        <OfficialSourceBar
          status={PAYMENTS_OFFICIAL.upi_global.status as OfficialStatus}
          sourceUrl={PAYMENTS_OFFICIAL.upi_global.source_url}
          sourceLabel={PAYMENTS_OFFICIAL.upi_global.publisher}
          checkedAt={PAYMENTS_OFFICIAL.upi_global.fetched_at}
          staleAfterDays={30}
        />
      </section>

      <div className="flex items-center justify-between gap-4 rounded-[16px] border border-[var(--emergency)]/40 bg-[var(--emergency)]/10 p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[#F28B82]" aria-hidden="true" />
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--text)]">
              UPI or card fraud? Call 1930 immediately
            </h2>
            <p className="text-[14px] text-[var(--muted)]">
              India&apos;s Cyber Crime Helpline (I4C / Ministry of Home Affairs) — also block your
              card inside your bank&apos;s app right away.
            </p>
          </div>
        </div>
        <a
          href="tel:1930"
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-[10px] bg-[var(--emergency)] px-4 font-semibold text-[#F4EFE6] hover:bg-[var(--emergency-hover)]"
        >
          Call 1930
        </a>
      </div>

      <AdviceDisclaimer topic="financial or tax" />
    </div>
  );
}
