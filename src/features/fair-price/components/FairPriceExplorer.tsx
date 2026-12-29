"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  CATEGORY_LABELS,
  DEMO_BENCHMARKS,
  estimateMeteredFare,
  evaluatePriceQuote,
  SCAM_ALERTS,
} from "../lib/pricing";

const REPORTS_STORAGE_KEY = "safargo_fair_price_notes_v1";

interface LocalPriceNote {
  id: string;
  city: string;
  item: string;
  amountPaid: number;
  note: string;
  createdAt: string;
}

export function FairPriceExplorer() {
  const [selectedId, setSelectedId] = useState<string>(DEMO_BENCHMARKS[0]?.id ?? "");
  const [quotedAmount, setQuotedAmount] = useState("150");
  const [quantity, setQuantity] = useState("1");
  const [extraFees, setExtraFees] = useState("0");

  // Transparent fare estimator (user enters official local tariff card numbers)
  const [baseFare, setBaseFare] = useState("28");
  const [baseKm, setBaseKm] = useState("1.5");
  const [perKmRate, setPerKmRate] = useState("19");
  const [distanceKm, setDistanceKm] = useState("5");
  const [waitingMin, setWaitingMin] = useState("5");
  const [nightPct, setNightPct] = useState("25");
  const [isNight, setIsNight] = useState(false);
  const [tolls, setTolls] = useState("0");

  const [notes, setNotes] = useState<LocalPriceNote[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [noteCity, setNoteCity] = useState("");
  const [noteItem, setNoteItem] = useState("");
  const [notePaid, setNotePaid] = useState("");
  const [noteText, setNoteText] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(REPORTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setNotes(parsed);
      }
    } catch {
      // Ignore invalid storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, notes]);

  const benchmark = useMemo(
    () => DEMO_BENCHMARKS.find((b) => b.id === selectedId) ?? null,
    [selectedId],
  );

  const checkResult = useMemo(
    () =>
      evaluatePriceQuote(
        benchmark,
        Number(quotedAmount) || 0,
        Number(quantity) || 1,
        Number(extraFees) || 0,
      ),
    [benchmark, extraFees, quantity, quotedAmount],
  );

  const fareResult = useMemo(
    () =>
      estimateMeteredFare({
        baseFare: Number(baseFare) || 0,
        baseKm: Number(baseKm) || 0,
        perKmRate: Number(perKmRate) || 0,
        distanceKm: Number(distanceKm) || 0,
        waitingMinutes: Number(waitingMin) || 0,
        waitingRatePerMin: 1,
        nightSurchargePct: Number(nightPct) || 0,
        isNight,
        tolls: Number(tolls) || 0,
      }),
    [baseFare, baseKm, distanceKm, isNight, nightPct, perKmRate, tolls, waitingMin],
  );

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    const city = noteCity.trim();
    const item = noteItem.trim();
    const amountPaid = Number(notePaid);
    if (!city || !item || !Number.isFinite(amountPaid) || amountPaid <= 0) return;
    setNotes((prev) => [
      {
        id: `note-${Date.now()}`,
        city,
        item,
        amountPaid,
        note: noteText.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setNoteCity("");
    setNoteItem("");
    setNotePaid("");
    setNoteText("");
  }

  const badgeVariant =
    checkResult.assessmentKey === "fair_price"
      ? ("success" as const)
      : checkResult.assessmentKey === "below_typical"
        ? ("navy" as const)
        : checkResult.assessmentKey === "insufficient_data"
          ? ("muted" as const)
          : ("amber" as const);

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-brand/40 bg-amber-soft/60 px-4 py-3 text-xs text-text-primary"
      >
        <Badge variant="amber">DEMO DATA · Reference Only</Badge>
        <span>
          Benchmarks below are illustrative demo ranges — always check the official city RTO tariff
          card or monument counter before paying.
        </span>
      </div>

      {/* Quote checker */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Check a quoted price</CardTitle>
              <CardDescription>
                Compare a driver or vendor quote against an illustrative reference band.
              </CardDescription>
            </div>
            <Badge variant={badgeVariant}>{checkResult.label}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs font-medium text-text-label sm:col-span-2">
              <span>Reference benchmark (DEMO)</span>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
              >
                {DEMO_BENCHMARKS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.city} · {b.itemName} (₹{b.minPrice}–₹{b.maxPrice})
                  </option>
                ))}
                <option value="__none__">No matching benchmark (test unknown state)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Quoted unit price (INR)</span>
              <input
                type="number"
                min={0}
                value={quotedAmount}
                onChange={(e) => setQuotedAmount(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Quantity / extra fees (INR)</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  aria-label="Quantity"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="min-h-[44px] w-20 rounded-xl border border-border-subtle bg-surface px-2 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
                />
                <input
                  type="number"
                  min={0}
                  aria-label="Extra fees"
                  value={extraFees}
                  onChange={(e) => setExtraFees(e.target.value)}
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-border-subtle bg-surface px-2 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
                />
              </div>
            </label>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface p-4 text-sm text-text-primary">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold text-navy-brand">
                Total quoted: ₹{checkResult.quotedTotal.toLocaleString("en-IN")}
              </span>
              {checkResult.fairMin !== null && checkResult.fairMax !== null ? (
                <span className="font-mono text-xs text-text-muted tabular-nums">
                  Demo range: ₹{checkResult.fairMin} – ₹{checkResult.fairMax} (typical ₹
                  {checkResult.typicalPrice})
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-text-muted">{checkResult.explanation}</p>
            {benchmark ? (
              <p className="mt-1 text-[11px] text-text-muted">
                {CATEGORY_LABELS[benchmark.category]} · {benchmark.notes}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Transparent fare estimator */}
      <Card>
        <CardHeader>
          <CardTitle>Metered auto / taxi fare estimator</CardTitle>
          <CardDescription>
            Plug in your city&apos;s official RTO base fare and per-km rate — pre-filled numbers are
            editable illustrative inputs only.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Base fare (₹)</span>
              <input
                type="number"
                min={0}
                value={baseFare}
                onChange={(e) => setBaseFare(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Base km</span>
              <input
                type="number"
                min={0}
                step="0.1"
                value={baseKm}
                onChange={(e) => setBaseKm(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>₹ / extra km</span>
              <input
                type="number"
                min={0}
                step="0.5"
                value={perKmRate}
                onChange={(e) => setPerKmRate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Trip km</span>
              <input
                type="number"
                min={0}
                step="0.5"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Wait (min)</span>
              <input
                type="number"
                min={0}
                value={waitingMin}
                onChange={(e) => setWaitingMin(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Tolls (₹)</span>
              <input
                type="number"
                min={0}
                value={tolls}
                onChange={(e) => setTolls(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-text-primary">
              <input
                type="checkbox"
                checked={isNight}
                onChange={(e) => setIsNight(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>Apply night surcharge (%)</span>
            </label>
            {isNight ? (
              <input
                type="number"
                min={0}
                max={100}
                aria-label="Night surcharge percentage"
                value={nightPct}
                onChange={(e) => setNightPct(e.target.value)}
                className="min-h-[38px] w-20 rounded-xl border border-border-subtle bg-surface px-2 font-mono text-sm tabular-nums"
              />
            ) : null}
            <div className="ml-auto font-mono text-lg font-bold tabular-nums text-navy-brand">
              Est. ₹{fareResult.total.toFixed(2)}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Scam awareness cards */}
      <section aria-labelledby="scam-alerts-heading" className="space-y-3">
        <h2 id="scam-alerts-heading" className="text-base font-bold text-navy-brand">
          Common tourist scams &amp; how to handle them
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SCAM_ALERTS.map((alert) => (
            <Card key={alert.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={alert.riskLevel === "critical" || alert.riskLevel === "high" ? "amber" : "neutral"}>
                    {alert.riskLevel.toUpperCase()} RISK
                  </Badge>
                  <Badge variant="muted">{alert.category}</Badge>
                </div>
                <CardTitle className="mt-1">{alert.title}</CardTitle>
                <CardDescription>{alert.summary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-text-muted">
                <div>
                  <strong className="text-text-primary">Red flags:</strong>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {alert.redFlags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong className="text-text-primary">What to do:</strong>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {alert.whatToDo.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Device-local quote log */}
      <Card>
        <CardHeader>
          <CardTitle>My paid price log (this device only)</CardTitle>
          <CardDescription>
            Record real fares or meal prices you paid during your trip. Saved privately in{" "}
            <code className="font-mono">localStorage</code> — not published to other users.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAddNote} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              placeholder="City (e.g. Pune)"
              value={noteCity}
              onChange={(e) => setNoteCity(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm"
            />
            <input
              placeholder="Item / ride"
              value={noteItem}
              onChange={(e) => setNoteItem(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm"
            />
            <input
              type="number"
              min={1}
              placeholder="Paid (₹)"
              value={notePaid}
              onChange={(e) => setNotePaid(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums"
            />
            <Button type="submit" variant="primary" size="md">
              Log price
            </Button>
            <input
              placeholder="Optional note (time of day, metered, receipt)"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm sm:col-span-4"
            />
          </form>

          {notes.length > 0 ? (
            <ul className="space-y-2">
              {notes.map((n) => (
                <li
                  key={n.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface p-3 text-xs"
                >
                  <div>
                    <strong className="text-text-primary">
                      {n.city} — {n.item}
                    </strong>{" "}
                    <span className="font-mono tabular-nums text-navy-brand">₹{n.amountPaid}</span>
                    {n.note ? <p className="text-text-muted">{n.note}</p> : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-text-muted">{n.createdAt}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setNotes((prev) => prev.filter((x) => x.id !== n.id))}
                    >
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
