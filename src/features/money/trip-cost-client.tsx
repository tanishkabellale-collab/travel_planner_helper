"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import { calculateTripCost } from "@/lib/money/calculator";

export function TripCostClient() {
  const [days, setDays] = useState(3);
  const [travellers, setTravellers] = useState(1);
  const [stayPerNight, setStayPerNight] = useState(2000);
  const [foodPerPersonDay, setFoodPerPersonDay] = useState(600);
  const [transportPerDay, setTransportPerDay] = useState(400);
  const [activitiesPerPersonDay, setActivitiesPerPersonDay] = useState(300);
  const [bufferPercent, setBufferPercent] = useState(15);

  const res = calculateTripCost({
    days,
    travellers,
    stayPerNight,
    foodPerPersonDay,
    transportPerDay,
    activitiesPerPersonDay,
    bufferPercent,
  });

  const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;

  return (
    <div className="mx-auto max-w-[960px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Wallet className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold leading-tight text-[var(--maroon)]">
              Trip Cost Calculator
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Enter your own estimates — we never substitute unverified average
              prices. Starting inputs are editable examples only.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="gold-ornament-border grid grid-cols-1 gap-4 rounded-[16px] bg-[var(--card)] p-6 sm:grid-cols-2">
          {[
            { label: "Trip days", value: days, set: setDays, min: 1 },
            { label: "Travellers", value: travellers, set: setTravellers, min: 1 },
            { label: "Stay per night (INR, group)", value: stayPerNight, set: setStayPerNight, min: 0 },
            { label: "Food per person / day (INR)", value: foodPerPersonDay, set: setFoodPerPersonDay, min: 0 },
            { label: "Transport / day (INR, group)", value: transportPerDay, set: setTransportPerDay, min: 0 },
            { label: "Entries / activities per person / day", value: activitiesPerPersonDay, set: setActivitiesPerPersonDay, min: 0 },
            { label: "Safety buffer (%)", value: bufferPercent, set: setBufferPercent, min: 0 },
          ].map((field) => (
            <label key={field.label} className="block text-[14px] font-semibold">
              <span className="text-[var(--ink)]">{field.label}</span>
              <input
                type="number"
                min={field.min}
                value={field.value}
                onChange={(e) => field.set(Number(e.target.value) || 0)}
                className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px] tabular-nums"
              />
            </label>
          ))}
        </div>

        <aside className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-3">
          <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
            Estimate breakdown
          </h2>
          <dl className="space-y-2 text-[15px]">
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">Stay ({Math.max(0, days - 1)} nights)</dt>
              <dd className="font-semibold tabular-nums">{fmt(res.stayTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">Food</dt>
              <dd className="font-semibold tabular-nums">{fmt(res.foodTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">Local transport</dt>
              <dd className="font-semibold tabular-nums">{fmt(res.transportTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">Activities &amp; entries</dt>
              <dd className="font-semibold tabular-nums">{fmt(res.activitiesTotal)}</dd>
            </div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2">
              <dt className="text-[var(--ink-muted)]">Subtotal</dt>
              <dd className="font-semibold tabular-nums">{fmt(res.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">Buffer ({bufferPercent}%)</dt>
              <dd className="font-semibold tabular-nums">{fmt(res.bufferAmount)}</dd>
            </div>
            <div className="flex justify-between border-t border-[var(--border)] pt-3 text-[20px] font-bold text-[var(--maroon)]">
              <dt>Estimated total</dt>
              <dd className="tabular-nums">{fmt(res.grandTotal)}</dd>
            </div>
            <div className="flex justify-between text-[14px] text-[var(--ink-muted)]">
              <dt>Per person</dt>
              <dd className="tabular-nums font-semibold">{fmt(res.perPersonTotal)}</dd>
            </div>
            <div className="flex justify-between text-[14px] text-[var(--ink-muted)]">
              <dt>Per day</dt>
              <dd className="tabular-nums font-semibold">{fmt(res.perDayTotal)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
