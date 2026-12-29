"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { calculateTripCosts } from "@/features/true-cost/lib/calculationEngine";

export function TrueCostExplorer() {
  const [title, setTitle] = useState("Maharashtra Heritage Trip (Estimate)");
  const [days, setDays] = useState(4);
  const [adults, setAdults] = useState(2);
  const [targetBudget, setTargetBudget] = useState(35000);
  const [transportCost, setTransportCost] = useState(8000);
  const [transportTaxPct, setTransportTaxPct] = useState(5);
  const [nightlyRate, setNightlyRate] = useState(3800);
  const [stayTaxPct, setStayTaxPct] = useState(12);
  const [dailyFood, setDailyFood] = useState(1200);
  const [activitiesTotal, setActivitiesTotal] = useState(3000);
  const [contingencyPct, setContingencyPct] = useState(10);

  const result = useMemo(() => {
    const start = new Date("2026-12-29T00:00:00Z");
    const end = new Date(start.getTime() + Math.max(0, days - 1) * 24 * 60 * 60 * 1000);
    const departureDate = start.toISOString().slice(0, 10);
    const returnDate = end.toISOString().slice(0, 10);
    const transportTaxAmount = (transportCost * transportTaxPct) / 100;
    const stayTaxAmount = (nightlyRate * Math.max(1, days - 1) * stayTaxPct) / 100;

    return calculateTripCosts({
      trip: {
        tripName: title,
        destinationCountry: "India",
        primaryCurrency: "INR",
        departureDate,
        returnDate,
        adultsCount: adults,
        childrenCount: 0,
        targetBudget,
        contingencyPct,
      },
      transports: [
        {
          id: "t1",
          transportMode: "train",
          provider: "Intercity Travel",
          basePrice: transportCost,
          taxes: transportTaxAmount,
          additionalCharges: 0,
          currency: "INR",
          passengers: adults,
          pricingScope: "per_person",
        },
      ],
      accommodations:
        days > 1
          ? [
              {
                id: "a1",
                propertyName: "Primary Stay",
                pricePerNight: nightlyRate,
                currency: "INR",
                checkInDate: departureDate,
                checkOutDate: returnDate,
                rooms: 1,
                cleaningFee: 0,
                taxes: stayTaxAmount,
                serviceCharges: 0,
              },
            ]
          : [],
      expenses: [
        {
          id: "e1",
          section: "food",
          title: "Meals & Drinking Water",
          amount: dailyFood,
          currency: "INR",
          frequency: "daily",
          quantity: days,
          pricingScope: "per_person",
        },
        {
          id: "e2",
          section: "activities",
          title: "Entry Fees & Guided Visits",
          amount: activitiesTotal,
          currency: "INR",
          frequency: "one_time",
          quantity: 1,
          pricingScope: "total",
        },
      ],
    });
  }, [
    title,
    days,
    adults,
    targetBudget,
    transportCost,
    transportTaxPct,
    nightlyRate,
    stayTaxPct,
    dailyFood,
    activitiesTotal,
    contingencyPct,
  ]);

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number.isFinite(n) ? n : 0);

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
      >
        <p className="text-navy-brand">
          <span className="font-semibold">Estimated Cost Calculator:</span> Outputs are computed
          locally by the ported <code>calculationEngine</code> from your inputs. MoSPI CPI official
          sync requires deploying Migration <code>202612290002</code> and the{" "}
          <code>sync-mospi-cpi</code> Edge Function.
        </p>
        <Badge variant="amber">Estimated · Offline Ready</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5 lg:col-span-7">
          <h2 className="text-base font-bold text-text-primary">Trip Inputs (INR)</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold text-text-muted sm:col-span-2">
              <span>Trip Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Days</span>
              <input
                type="number"
                min={1}
                max={60}
                value={days}
                onChange={(e) => setDays(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Adults</span>
              <input
                type="number"
                min={1}
                max={20}
                value={adults}
                onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Target Budget (INR)</span>
              <input
                type="number"
                min={0}
                value={targetBudget}
                onChange={(e) => setTargetBudget(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Contingency Buffer (%)</span>
              <input
                type="number"
                min={0}
                max={50}
                value={contingencyPct}
                onChange={(e) => setContingencyPct(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Transport / Person (INR)</span>
              <input
                type="number"
                min={0}
                value={transportCost}
                onChange={(e) => setTransportCost(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Transport Tax (%)</span>
              <input
                type="number"
                min={0}
                max={30}
                value={transportTaxPct}
                onChange={(e) => setTransportTaxPct(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Stay Nightly Rate (INR)</span>
              <input
                type="number"
                min={0}
                value={nightlyRate}
                onChange={(e) => setNightlyRate(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Stay GST / Tax (%)</span>
              <input
                type="number"
                min={0}
                max={30}
                value={stayTaxPct}
                onChange={(e) => setStayTaxPct(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Food / Person / Day (INR)</span>
              <input
                type="number"
                min={0}
                value={dailyFood}
                onChange={(e) => setDailyFood(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-text-muted">
              <span>Activities (Group Total, INR)</span>
              <input
                type="number"
                min={0}
                value={activitiesTotal}
                onChange={(e) => setActivitiesTotal(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </label>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5 lg:col-span-5">
          <h2 className="text-base font-bold text-text-primary">Computed Breakdown</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border-subtle bg-surface p-3.5">
              <p className="text-[11px] font-semibold uppercase text-text-muted">Grand Total</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-text-primary">
                {fmt(result.grandTotal)}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface p-3.5">
              <p className="text-[11px] font-semibold uppercase text-text-muted">Per Person</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-text-primary">
                {fmt(result.perPersonTotal)}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface p-3.5">
              <p className="text-[11px] font-semibold uppercase text-text-muted">Daily Average</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-text-primary">
                {fmt(result.dailyAverage)}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface p-3.5">
              <p className="text-[11px] font-semibold uppercase text-text-muted">Remaining</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-text-primary">
                {result.remainingBudget === null ? "—" : fmt(result.remainingBudget)}
              </p>
            </div>
          </div>

          <dl className="space-y-2 border-t border-border-subtle pt-3 text-xs">
            <div className="flex justify-between">
              <dt className="text-text-muted">Transportation</dt>
              <dd className="font-mono tabular-nums text-text-primary">
                {fmt(result.subtotals.transportation)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Accommodation ({result.nights} nights)</dt>
              <dd className="font-mono tabular-nums text-text-primary">
                {fmt(result.subtotals.accommodation)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Food</dt>
              <dd className="font-mono tabular-nums text-text-primary">
                {fmt(result.subtotals.food)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Activities</dt>
              <dd className="font-mono tabular-nums text-text-primary">
                {fmt(result.subtotals.activities)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Taxes &amp; Hidden Fees</dt>
              <dd className="font-mono tabular-nums text-text-primary">
                {fmt(result.subtotals.taxes + result.subtotals.hiddenFees)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Contingency Reserve</dt>
              <dd className="font-mono tabular-nums text-text-primary">
                {fmt(result.subtotals.contingencyReserve)}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
