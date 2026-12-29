"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { assessFairPrice, estimateTransportFare } from "@/features/fair-price/lib/pricingEngine";

const DEMO_BENCHMARKS = [
  {
    id: "auto-city-5km",
    label: "City Auto Ride (~5 km, Demo Reference)",
    category: "local_transport",
    low_price: 85,
    typical_price: 110,
    high_price: 145,
    currency: "INR",
  },
  {
    id: "meal-casual",
    label: "Casual Local Meal (Per Person, Demo Reference)",
    category: "food",
    low_price: 120,
    typical_price: 220,
    high_price: 350,
    currency: "INR",
  },
];

const DEMO_RULE = {
  base_fare: 26,
  base_distance_km: 1.5,
  per_km_rate: 17,
  waiting_per_min: 1.5,
  night_multiplier: 1.25,
  currency: "INR",
};

const SCAM_ADVISORIES = [
  {
    title: "Refusing the Meter / Flat-Rate Inflation",
    risk: "high" as const,
    tip: "Ask to use the official meter before boarding, or use verified prepaid counters at stations and airports.",
  },
  {
    title: "Unrequested 'Closed Attraction' Redirect",
    risk: "high" as const,
    tip: "Verify opening hours directly on official tourism or ASI sources before changing your destination.",
  },
  {
    title: "Dynamic Currency Conversion (DCC) Markup",
    risk: "medium" as const,
    tip: "Always pay in INR rather than your home card currency to avoid unfavorable merchant conversion spreads.",
  },
];

export function FairPriceExplorer() {
  const [selectedId, setSelectedId] = useState(DEMO_BENCHMARKS[0]?.id ?? "auto-city-5km");
  const [quotedPrice, setQuotedPrice] = useState(180);
  const [distanceKm, setDistanceKm] = useState(5);
  const [isNight, setIsNight] = useState(false);

  const benchmark = useMemo(
    () => DEMO_BENCHMARKS.find((b) => b.id === selectedId) ?? DEMO_BENCHMARKS[0],
    [selectedId],
  );

  const assessment = useMemo(
    () =>
      assessFairPrice({
        quotedPrice,
        quotedCurrency: "INR",
        category: benchmark?.category,
        benchmark,
      }),
    [quotedPrice, benchmark],
  );

  const fare = useMemo(
    () => estimateTransportFare({ rule: DEMO_RULE, distanceKm, isNight }),
    [distanceKm, isNight],
  );

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
      >
        <p className="text-navy-brand">
          <span className="font-semibold">Demo Reference Benchmarks:</span> Calculations run on the
          ported <code>pricingEngine</code> using sample demo ranges — verify official local meter
          tariffs separately. Supabase schema ready in Migration <code>202612290003</code>.
        </p>
        <Badge variant="amber">Estimated / Demo Data</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5">
          <h2 className="text-base font-bold text-text-primary">Fair-Price Quote Checker</h2>
          <label className="block space-y-1 text-xs font-semibold text-text-muted">
            <span>Demo Benchmark</span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
            >
              {DEMO_BENCHMARKS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-xs font-semibold text-text-muted">
            <span>Quoted Price (INR)</span>
            <input
              type="number"
              min={0}
              value={quotedPrice}
              onChange={(e) => setQuotedPrice(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
            />
          </label>
          <div className="rounded-xl border border-border-subtle bg-surface p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase text-text-muted">Assessment</span>
              <Badge variant="navy">{assessment.label ?? assessment.assessment ?? "Checked"}</Badge>
            </div>
            <p className="text-sm text-text-primary">
              Typical demo benchmark:{" "}
              <strong className="font-mono">₹{benchmark?.typical_price}</strong>
              {typeof assessment.variancePct === "number"
                ? ` (${assessment.variancePct > 0 ? "+" : ""}${assessment.variancePct.toFixed(1)}%)`
                : ""}
            </p>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5">
          <h2 className="text-base font-bold text-text-primary">Transport Fare Estimator (Demo)</h2>
          <label className="block space-y-1 text-xs font-semibold text-text-muted">
            <span>Distance (km)</span>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Math.max(0.5, Number(e.target.value)))}
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-text-primary">
            <input
              type="checkbox"
              checked={isNight}
              onChange={(e) => setIsNight(e.target.checked)}
              className="h-4 w-4 rounded border-border-subtle"
            />
            <span>Apply night surcharge (1.25× demo multiplier)</span>
          </label>
          <div className="rounded-xl border border-border-subtle bg-surface p-4">
            <p className="text-xs font-semibold uppercase text-text-muted">Estimated Fare</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-text-primary">
              {fare.ok
                ? `₹${Math.round(fare.totalEstimated ?? fare.estimatedTypical ?? 0)}`
                : fare.message}
            </p>
          </div>
        </section>
      </div>

      <section className="space-y-3 rounded-2xl border border-border-subtle bg-surface-elevated p-5">
        <h2 className="text-base font-bold text-text-primary">Common Tourist Scam Advisories</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {SCAM_ADVISORIES.map((item) => (
            <article
              key={item.title}
              className="space-y-2 rounded-xl border border-border-subtle bg-surface p-4"
            >
              <Badge variant={item.risk === "high" ? "danger" : "amber"}>{item.risk} risk</Badge>
              <h3 className="text-sm font-bold text-text-primary">{item.title}</h3>
              <p className="text-xs leading-relaxed text-text-muted">{item.tip}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
