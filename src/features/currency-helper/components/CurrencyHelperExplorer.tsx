"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { CurrencyIcon, ShieldIcon } from "@/components/ui/Icons";
import {
  formatSnapshotDate,
  OFFLINE_CACHE_KEYS,
  readOfflineSnapshot,
  saveOfflineSnapshot,
} from "@/features/shared-dhruv/offline-cache";
import { PAYMENT_RULES_STALE_DAYS, PAYMENTS_OFFICIAL } from "../data/payments-official-data";
import {
  compareBankCardFees,
  estimateDccComparison,
  estimateTcs206C1G,
  type TcsPurpose,
} from "../lib/payment-calculator";
import { PaymentSourceBanner } from "./PaymentSourceBanner";

interface CurrencyHelperExplorerProps {
  evaluatedAtIso: string;
}

interface LiveFxData {
  date: string;
  provider: string;
  provider_url: string;
  attribution: string;
  rates_inr_per_unit: Record<string, number>;
}

const CURRENCY_OPTIONS = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "AED",
  "SGD",
  "AUD",
  "CAD",
  "CHF",
  "THB",
] as const;

export function CurrencyHelperExplorer({ evaluatedAtIso }: CurrencyHelperExplorerProps) {
  const [selectedBankId, setSelectedBankId] = useState("hdfc-debit-standard");
  const [foreignAmount, setForeignAmount] = useState(100);
  const [currencyCode, setCurrencyCode] = useState<string>("USD");
  const [userRate, setUserRate] = useState("");
  const [rateDate, setRateDate] = useState("");
  const [liveFx, setLiveFx] = useState<LiveFxData | null>(null);
  const [fxLoading, setFxLoading] = useState(false);
  const [fxError, setFxError] = useState<string | null>(null);
  const [usingCachedFx, setUsingCachedFx] = useState<string | null>(null);
  const [isAtmWithdrawal, setIsAtmWithdrawal] = useState(false);
  const [useDcc, setUseDcc] = useState(false);
  const [customMarkupPct, setCustomMarkupPct] = useState("3.5");
  const [customFlatInr, setCustomFlatInr] = useState("0");

  const fetchLiveFx = useCallback(async (signal?: AbortSignal) => {
    setFxLoading(true);
    setFxError(null);
    setUsingCachedFx(null);
    try {
      const response = await fetch("/api/fx", { signal });
      if (!response.ok) throw new Error("unavailable");
      const data = (await response.json()) as LiveFxData;
      setLiveFx(data);
      setRateDate(data.date);
      saveOfflineSnapshot(OFFLINE_CACHE_KEYS.fx, data);
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      const snap = readOfflineSnapshot<LiveFxData>(OFFLINE_CACHE_KEYS.fx);
      if (snap) {
        setLiveFx(snap.data);
        setRateDate(snap.data.date);
        setUsingCachedFx(snap.cachedAt);
        setFxError(
          `Offline — showing last cached rate from ${formatSnapshotDate(snap.cachedAt)}. Confirm with your bank before paying.`,
        );
      } else {
        setFxError("Live rate unavailable right now — enter a rate manually from your bank.");
      }
    } finally {
      setFxLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void fetchLiveFx(controller.signal), 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchLiveFx]);

  const effectiveRate = useMemo(() => {
    if (userRate && Number(userRate) > 0) return Number(userRate);
    return liveFx?.rates_inr_per_unit[currencyCode] ?? null;
  }, [userRate, liveFx, currencyCode]);

  const nowMs = useMemo(() => {
    const parsed = new Date(evaluatedAtIso).getTime();
    return Number.isNaN(parsed) ? undefined : parsed;
  }, [evaluatedAtIso]);

  const selectedBank = useMemo(
    () => PAYMENTS_OFFICIAL.bank_charges.find((bank) => bank.id === selectedBankId) ?? null,
    [selectedBankId],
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
      baseInr,
      markupPct,
      flatInr,
      feeBeforeGst,
      totalBeforeGst: baseInr + feeBeforeGst,
    };
  }, [
    foreignAmount,
    effectiveRate,
    selectedBank,
    useDcc,
    isAtmWithdrawal,
    customMarkupPct,
    customFlatInr,
  ]);

  const [includeGst, setIncludeGst] = useState(true);
  const [merchantSpreadPct, setMerchantSpreadPct] = useState(4);
  const [copiedBreakdown, setCopiedBreakdown] = useState(false);
  const [tcsPurpose, setTcsPurpose] = useState<TcsPurpose>("other_lrs");
  const [tcsAmount, setTcsAmount] = useState("1200000");
  const [tcsHasPan, setTcsHasPan] = useState(true);

  const sideBySideCards = useMemo(
    () =>
      calc
        ? compareBankCardFees({
            baseInr: calc.baseInr,
            includeDcc: useDcc,
            includeAtm: isAtmWithdrawal,
            includeGst,
            gstPct: 18,
          })
        : [],
    [calc, useDcc, isAtmWithdrawal, includeGst],
  );

  const dccCompare = useMemo(() => {
    if (!calc) return null;
    const bankForex =
      selectedBank && selectedBank.forex_markup_pct !== null
        ? selectedBank.forex_markup_pct
        : Number(customMarkupPct) || 0;
    const bankDcc =
      selectedBank && selectedBank.dcc_markup_pct !== null ? selectedBank.dcc_markup_pct : 0;
    return estimateDccComparison({
      baseInr: calc.baseInr,
      bankForexMarkupPct: bankForex,
      bankDccMarkupPct: bankDcc,
      merchantSpreadPct,
      includeGst,
    });
  }, [calc, customMarkupPct, includeGst, merchantSpreadPct, selectedBank]);

  async function handleCopyBreakdown() {
    if (!calc || !dccCompare) return;
    const lines = [
      `Safar Go FX & Card Fee Estimate (${foreignAmount} ${currencyCode})`,
      `Indicative rate: ₹${effectiveRate} / ${currencyCode} (date: ${rateDate || "manual"})`,
      `Base INR: ₹${calc.baseInr.toFixed(2)}`,
      ...sideBySideCards.map(
        (row) =>
          `${row.bank} (${row.product}): +₹${row.totalFeeInr.toFixed(2)} → Total ₹${row.totalChargeInr.toFixed(2)}`,
      ),
      `Local vs DCC (merchant spread ${merchantSpreadPct}%): Local ₹${dccCompare.localCurrencyTotalInr.toFixed(2)} vs DCC ₹${dccCompare.dccTotalInr.toFixed(2)} (+₹${dccCompare.extraCostInr.toFixed(2)})`,
      "Note: Estimate only — final settlement depends on your card issuer & merchant rate.",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedBreakdown(true);
      window.setTimeout(() => setCopiedBreakdown(false), 2500);
    } catch {
      setCopiedBreakdown(false);
    }
  }

  const tcsEstimate = useMemo(
    () =>
      estimateTcs206C1G({
        purpose: tcsPurpose,
        amountInr: Number(tcsAmount) || 0,
        hasPan: tcsHasPan,
      }),
    [tcsAmount, tcsHasPan, tcsPurpose],
  );

  return (
    <div className="space-y-6">
      {/* Dynamic Currency Conversion (DCC) warning */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-amber-brand/40 bg-amber-soft p-4 text-sm text-text-primary"
      >
        <Badge variant="amber" className="mt-0.5 shrink-0">
          DCC Warning
        </Badge>
        <p className="leading-relaxed">
          <strong className="text-navy-brand">Dynamic Currency Conversion (DCC):</strong> When
          paying abroad, always check whether the terminal offers to charge in INR instead of local
          currency. Official bank schedules differ sharply — HDFC lists{" "}
          <strong className="tabular-nums">1% + taxes</strong> DCC markup (Mar 2025 PDF), while
          ICICI lists <strong className="tabular-nums">3.50% + GST</strong> (w.e.f. 21 Jun 2026), on
          top of the merchant&apos;s own exchange rate.
        </p>
      </div>

      {/* Converter + Fee Calculator */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <CurrencyIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <CardTitle>Currency converter &amp; fee estimate</CardTitle>
                <CardDescription>
                  Live indicative rates load automatically (ECB via Frankfurter; AED by Exchange
                  Rate API), or enter your bank&apos;s rate manually.
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {liveFx ? (
                <Badge variant={usingCachedFx ? "amber" : "success"}>
                  {usingCachedFx
                    ? `Offline · cached ${formatSnapshotDate(usingCachedFx)}`
                    : `Live rate · ${liveFx.date}`}
                </Badge>
              ) : (
                <Badge variant="muted">
                  {fxLoading ? "Fetching live rate…" : "Manual rate mode"}
                </Badge>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={fxLoading}
                onClick={() => void fetchLiveFx()}
              >
                Refresh
              </Button>
              <Link
                href="/features/my-travel-kit"
                className="inline-flex min-h-[34px] items-center rounded-lg border border-border-subtle bg-surface px-3 text-xs font-medium text-navy-brand hover:bg-surface-elevated"
              >
                Pocket Kit
              </Link>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <p className="text-xs leading-relaxed text-text-muted">
            {liveFx ? (
              <>
                Source:{" "}
                <a
                  href={liveFx.provider_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent underline"
                >
                  {liveFx.attribution}
                </a>
                . Indicative mid-market rate; your bank sets final settlement rates.
              </>
            ) : (
              fxError || PAYMENTS_OFFICIAL.reference_rates.note
            )}
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block min-w-0 space-y-2">
              <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                Amount
              </span>
              <input
                type="number"
                min={1}
                step="any"
                value={foreignAmount}
                onChange={(event) => setForeignAmount(Number(event.target.value) || 0)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              />
              <div className="flex flex-wrap gap-1.5">
                {[50, 100, 500, 1000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setForeignAmount(preset)}
                    className={[
                      "min-h-[28px] rounded-full border px-2.5 text-[11px] font-medium tabular-nums transition-colors",
                      foreignAmount === preset
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border-subtle bg-surface text-text-muted hover:text-text-primary",
                    ].join(" ")}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </label>

            <label className="block min-w-0 space-y-2">
              <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                Currency
              </span>
              <select
                value={currencyCode}
                onChange={(event) => {
                  setCurrencyCode(event.target.value);
                  setUserRate("");
                }}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {CURRENCY_OPTIONS.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>

            <label className="block min-w-0 space-y-2">
              <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                INR per 1 {currencyCode}{" "}
                {liveFx?.rates_inr_per_unit[currencyCode] && !userRate ? "(live)" : "(override)"}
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
                onChange={(event) => setUserRate(event.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              />
            </label>

            <label className="block min-w-0 space-y-2">
              <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                Rate date
              </span>
              <input
                type="date"
                value={rateDate}
                onChange={(event) => setRateDate(event.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block min-w-0 space-y-2">
              <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                Card / fee schedule
              </span>
              <select
                value={selectedBankId}
                onChange={(event) => setSelectedBankId(event.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {PAYMENTS_OFFICIAL.bank_charges.map((bank) => (
                  <option key={bank.id} value={bank.id}>
                    {bank.bank} ({bank.status === "verified_official" ? "Verified" : "Unknown"})
                  </option>
                ))}
                <option value="custom">Custom (enter your own fees)</option>
              </select>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 self-end rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary">
              <input
                type="checkbox"
                checked={isAtmWithdrawal}
                onChange={(event) => setIsAtmWithdrawal(event.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>International ATM withdrawal</span>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 self-end rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary">
              <input
                type="checkbox"
                checked={useDcc}
                onChange={(event) => setUseDcc(event.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>Charged in INR abroad (DCC)</span>
            </label>
          </div>

          {selectedBankId === "custom" || selectedBank?.status === "unknown" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block min-w-0 space-y-2">
                <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                  Your card markup (%)
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={customMarkupPct}
                  onChange={(event) => setCustomMarkupPct(event.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
              </label>

              <label className="block min-w-0 space-y-2">
                <span className="block text-xs font-semibold tracking-wider text-text-label uppercase">
                  Flat ATM fee (INR)
                </span>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={customFlatInr}
                  onChange={(event) => setCustomFlatInr(event.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
              </label>
            </div>
          ) : null}

          {calc ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-accent/35 bg-surface p-4 sm:grid-cols-3">
                <div className="min-w-0">
                  <p className="text-xs text-text-muted">
                    Base amount ({rateDate ? `rate date ${rateDate}` : "date not entered"})
                  </p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-text-primary">
                    ₹{calc.baseInr.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-text-muted">
                    Estimated bank fee ({calc.markupPct}% + ₹{calc.flatInr}, excl. GST)
                  </p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-amber-brand">
                    ₹{calc.feeBeforeGst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-text-muted">Total before GST &amp; ATM operator fee</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-accent">
                    ₹{calc.totalBeforeGst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-text-label">
                    Side-by-side verified card comparison
                  </h3>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-text-primary">
                    <input
                      type="checkbox"
                      checked={includeGst}
                      onChange={(e) => setIncludeGst(e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    <span>Include 18% GST estimate on bank fee</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {sideBySideCards.map((row) => (
                    <div
                      key={row.id}
                      className="rounded-xl border border-border-subtle bg-surface-elevated p-3 text-xs"
                    >
                      <div className="font-semibold text-navy-brand">{row.bank}</div>
                      <div className="text-[11px] text-text-muted">{row.product}</div>
                      <div className="mt-2 font-mono text-base font-bold tabular-nums text-text-primary">
                        +₹{row.totalFeeInr.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </div>
                      <div className="mt-0.5 text-[11px] text-text-muted">
                        Total ₹
                        {row.totalChargeInr.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        {row.id === "sbi-travelcard" && isAtmWithdrawal
                          ? " (+ per-FX ATM fee)"
                          : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {dccCompare ? (
                <div className="space-y-3 rounded-xl border border-amber-brand/40 bg-amber-soft/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-navy-brand">
                        Pay in {currencyCode} vs Pay in INR (DCC trap estimator)
                      </h3>
                      <p className="text-[11px] text-text-muted">
                        Uses your selected bank&apos;s verified forex/DCC markup plus an adjustable
                        illustrative merchant rate spread.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCopyBreakdown}
                    >
                      {copiedBreakdown ? "Copied breakdown" : "Copy breakdown"}
                    </Button>
                  </div>

                  <label className="flex flex-wrap items-center gap-3 text-xs text-text-primary">
                    <span className="font-medium">
                      Merchant terminal spread: {merchantSpreadPct.toFixed(1)}%
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      step={0.5}
                      value={merchantSpreadPct}
                      onChange={(e) => setMerchantSpreadPct(Number(e.target.value))}
                      aria-label="Illustrative merchant DCC exchange spread percentage"
                      className="w-40 accent-[var(--accent)]"
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl border border-border-subtle bg-surface p-3">
                      <div className="text-text-muted">Pay in {currencyCode} (local)</div>
                      <div className="mt-1 font-mono text-base font-bold tabular-nums text-text-primary">
                        ₹
                        {dccCompare.localCurrencyTotalInr.toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border-subtle bg-surface p-3">
                      <div className="text-text-muted">Pay in INR (DCC)</div>
                      <div className="mt-1 font-mono text-base font-bold tabular-nums text-amber-brand">
                        ₹
                        {dccCompare.dccTotalInr.toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border-subtle bg-surface p-3">
                      <div className="text-text-muted">Estimated difference</div>
                      <div className="mt-1 font-mono text-base font-bold tabular-nums text-accent">
                        {dccCompare.extraCostInr >= 0 ? "+" : ""}₹
                        {dccCompare.extraCostInr.toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}{" "}
                        <span className="text-xs font-normal">
                          ({dccCompare.extraCostPct.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-xl border border-border-subtle bg-surface p-4 text-sm text-text-muted">
              Enter a current INR exchange rate from your bank or FBIL above to calculate an
              estimate. Safar Go intentionally leaves live FX rates blank rather than showing a
              stale or invented number.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bank debit card schedules */}
      <Card>
        <CardHeader>
          <CardTitle>Official bank debit card schedules</CardTitle>
          <CardDescription>
            Standard forex markup, international ATM withdrawal charges, and DCC markups from
            fetched bank documents.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {PAYMENTS_OFFICIAL.bank_charges.map((bank) => (
            <article
              key={bank.id}
              className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-navy-brand">
                  {bank.bank} — <span className="font-normal text-text-muted">{bank.product}</span>
                </h3>
                <span className="font-mono text-xs text-text-muted tabular-nums">
                  Published: {bank.published_date || "Unknown"}
                </span>
              </div>

              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                <div className="min-w-0">
                  <dt className="text-xs text-text-muted">Forex markup</dt>
                  <dd className="font-medium tabular-nums text-text-primary">
                    {bank.forex_markup_pct !== null
                      ? `${bank.forex_markup_pct}% + taxes`
                      : "Unknown"}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-text-muted">Intl ATM cash withdrawal</dt>
                  <dd className="font-medium tabular-nums text-text-primary">
                    {bank.intl_atm_withdrawal_flat_inr !== null
                      ? `₹${bank.intl_atm_withdrawal_flat_inr} + ${bank.forex_markup_pct}%`
                      : "Unknown"}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-text-muted">DCC markup</dt>
                  <dd className="font-medium tabular-nums text-text-primary">
                    {bank.dcc_markup_pct !== null ? `${bank.dcc_markup_pct}% + taxes` : "Unknown"}
                  </dd>
                </div>
              </dl>

              <p className="text-xs leading-relaxed text-text-muted">{bank.markup_note}</p>

              <PaymentSourceBanner
                status={bank.status}
                sourceUrl={bank.source_url}
                sourceLabel={bank.publisher}
                checkedAt={bank.fetched_at}
                staleAfterDays={PAYMENT_RULES_STALE_DAYS}
                nowMs={nowMs}
              />
            </article>
          ))}
        </CardContent>
      </Card>

      {/* RBI LRS & TCS */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>RBI LRS Limit</CardTitle>
            <p className="font-mono text-2xl font-semibold tabular-nums text-accent">
              USD {PAYMENTS_OFFICIAL.lrs.annual_limit_usd.toLocaleString("en-US")} / FY
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-text-muted">
              {PAYMENTS_OFFICIAL.lrs.private_visits_note}
            </p>
            <PaymentSourceBanner
              status={PAYMENTS_OFFICIAL.lrs.status}
              sourceUrl={PAYMENTS_OFFICIAL.lrs.source_url}
              sourceLabel={PAYMENTS_OFFICIAL.lrs.citation}
              checkedAt={PAYMENTS_OFFICIAL.lrs.fetched_at}
              staleAfterDays={PAYMENT_RULES_STALE_DAYS}
              nowMs={nowMs}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>TCS on Foreign Remittances (Section 206C(1G))</CardTitle>
            <p className="font-mono text-2xl font-semibold tabular-nums text-accent">
              Threshold: ₹10,00,000 / FY
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-border-subtle bg-surface p-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium text-text-label sm:col-span-2">
                <span>Purpose</span>
                <select
                  value={tcsPurpose}
                  onChange={(e) => setTcsPurpose(e.target.value as TcsPurpose)}
                  className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-surface-elevated px-2.5 text-xs text-text-primary"
                >
                  <option value="other_lrs">Other LRS remittances (20% above ₹10L)</option>
                  <option value="tour_package">Overseas tour package (5% to ₹10L, 20% excess)</option>
                  <option value="education_medical">Education / medical (5% above ₹10L)</option>
                  <option value="education_loan_80e">Education loan u/s 80E (0% exempt)</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-text-label">
                <span>Annual FY spend (INR)</span>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={tcsAmount}
                  onChange={(e) => setTcsAmount(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-border-subtle bg-surface-elevated px-2.5 font-mono text-xs tabular-nums text-text-primary"
                />
              </label>
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2 self-end text-xs text-text-primary">
                <input
                  type="checkbox"
                  checked={tcsHasPan}
                  onChange={(e) => setTcsHasPan(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span>Valid PAN provided</span>
              </label>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border-subtle pt-2 sm:col-span-2">
                <span className="text-xs text-text-muted">{tcsEstimate.ruleSummary}</span>
                <span className="font-mono text-base font-bold tabular-nums text-navy-brand">
                  Est. TCS: ₹{tcsEstimate.tcsInr.toLocaleString("en-IN")} (
                  {tcsEstimate.effectiveRatePct}%)
                </span>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-text-muted">{PAYMENTS_OFFICIAL.tcs.note}</p>
            <PaymentSourceBanner
              status={PAYMENTS_OFFICIAL.tcs.status}
              sourceUrl={PAYMENTS_OFFICIAL.tcs.source_url}
              sourceLabel={PAYMENTS_OFFICIAL.tcs.publisher}
              checkedAt={PAYMENTS_OFFICIAL.tcs.fetched_at}
              staleAfterDays={PAYMENT_RULES_STALE_DAYS}
              nowMs={nowMs}
            />
          </CardContent>
        </Card>
      </div>

      {/* UPI International */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>UPI International acceptance</CardTitle>
            <Badge variant="success">
              {PAYMENTS_OFFICIAL.upi_global.countries.length} countries (PIB)
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-text-muted">
            {PAYMENTS_OFFICIAL.upi_global.note}
          </p>
          <div className="flex flex-wrap gap-2">
            {PAYMENTS_OFFICIAL.upi_global.countries.map((country) => (
              <Badge key={country} variant="neutral">
                {country}
              </Badge>
            ))}
          </div>
          <PaymentSourceBanner
            status={PAYMENTS_OFFICIAL.upi_global.status}
            sourceUrl={PAYMENTS_OFFICIAL.upi_global.source_url}
            sourceLabel={PAYMENTS_OFFICIAL.upi_global.publisher}
            checkedAt={PAYMENTS_OFFICIAL.upi_global.fetched_at}
            staleAfterDays={PAYMENT_RULES_STALE_DAYS}
            nowMs={nowMs}
          />
        </CardContent>
      </Card>

      {/* Cyber Crime 1930 Emergency Callout */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--danger)]/15 text-[var(--danger)]">
            <ShieldIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-navy-brand">
              UPI or card fraud? Call 1930 immediately
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              India&apos;s Cyber Crime Helpline (I4C / Ministry of Home Affairs) — also block your
              card inside your bank&apos;s app right away.
            </p>
          </div>
        </div>
        <a
          href="tel:1930"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[var(--danger)] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Call 1930
        </a>
      </div>

      <p
        role="note"
        className="rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 text-xs leading-relaxed text-text-muted"
      >
        <strong className="text-text-primary">Note:</strong> Rules, fees, GST, and policy terms
        change without notice. Verify directly with the linked official source before booking or
        travelling. Safar Go provides sourced reference information — not financial or tax advice.
      </p>
    </div>
  );
}
