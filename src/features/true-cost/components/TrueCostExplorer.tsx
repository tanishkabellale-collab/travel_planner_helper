"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  buildCostCsv,
  computeTripCostBreakdown,
  DEFAULT_TRIP_CONFIG,
  HIDDEN_COST_TEMPLATES,
  INITIAL_DEMO_ITEMS,
  SECTION_LABELS,
  SECTION_META,
} from "../lib/calculator";
import type {
  BillingCycle,
  ChargeType,
  CostLineItem,
  ExpenseSection,
  PricingScope,
  TripCostConfig,
} from "../types";

const STORAGE_KEY = "safargo_true_cost_v1";
const CURRENCIES = ["INR", "USD", "EUR", "GBP", "JPY", "AED", "SGD", "AUD", "CAD", "THB"] as const;

interface SavedState {
  config: TripCostConfig;
  items: CostLineItem[];
}

export function TrueCostExplorer() {
  const [config, setConfig] = useState<TripCostConfig>(DEFAULT_TRIP_CONFIG);
  const [items, setItems] = useState<CostLineItem[]>([...INITIAL_DEMO_ITEMS]);
  const [hydrated, setHydrated] = useState(false);

  const [fxRates, setFxRates] = useState<Record<string, number> | null>(null);
  const [fxDate, setFxDate] = useState<string | null>(null);
  const [fxAttribution, setFxAttribution] = useState<string | null>(null);
  const [displayCurrency, setDisplayCurrency] = useState<string>("INR");

  const [newTitle, setNewTitle] = useState("");
  const [newSection, setNewSection] = useState<ExpenseSection>("food");
  const [newAmount, setNewAmount] = useState("500");
  const [newQty, setNewQty] = useState("1");
  const [newChargeType, setNewChargeType] = useState<ChargeType>("fixed");
  const [newCycle, setNewCycle] = useState<BillingCycle>("one_time");
  const [newScope, setNewScope] = useState<PricingScope>("group");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedState>;
        if (parsed.config && Array.isArray(parsed.items)) {
          setConfig({ ...DEFAULT_TRIP_CONFIG, ...parsed.config });
          setItems(parsed.items);
        }
      }
    } catch {
      // Ignore corrupt localStorage and keep clean defaults
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ config, items }));
    } catch {
      // Ignore storage quota errors
    }
  }, [config, hydrated, items]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/fx", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            date?: string;
            attribution?: string;
            rates_inr_per_unit?: Record<string, number>;
          } | null,
        ) => {
          if (data?.rates_inr_per_unit) {
            setFxRates(data.rates_inr_per_unit);
            setFxDate(data.date ?? null);
            setFxAttribution(data.attribution ?? null);
          }
        },
      )
      .catch(() => {
        // Indicative conversion is optional; base INR estimator always works offline
      });
    return () => controller.abort();
  }, []);

  const breakdown = useMemo(() => computeTripCostBreakdown(config, items), [config, items]);

  const inrPerDisplay = displayCurrency === "INR" ? 1 : (fxRates?.[displayCurrency] ?? null);
  const convert = (amountInr: number): string => {
    if (displayCurrency === "INR" || !inrPerDisplay || inrPerDisplay <= 0) {
      return `₹${amountInr.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
    }
    return `${displayCurrency} ${(amountInr / inrPerDisplay).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  };

  function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    const amount = Number(newAmount);
    const qty = Number(newQty);
    if (!title) {
      setFormError("Enter an item name.");
      return;
    }
    if (!Number.isFinite(amount) || amount < 0) {
      setFormError("Amount must be 0 or greater.");
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError("Quantity must be greater than 0.");
      return;
    }
    setFormError(null);
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        section: newSection,
        unitAmount: amount,
        quantity: qty,
        chargeType: newChargeType,
        billingCycle: newCycle,
        pricingScope: newScope,
      },
    ]);
    setNewTitle("");
    setNewAmount("500");
    setNewQty("1");
  }

  function handleAddTemplate(idx: number) {
    const tpl = HIDDEN_COST_TEMPLATES[idx];
    if (!tpl) return;
    setItems((prev) => [
      ...prev,
      { ...tpl, id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
    ]);
  }

  function handleExportCsv() {
    const csv = buildCostCsv(config, items, breakdown);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${config.tripName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "trip"}-cost.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleResetDemo() {
    setConfig(DEFAULT_TRIP_CONFIG);
    setItems([...INITIAL_DEMO_ITEMS]);
    setDisplayCurrency("INR");
  }

  const statusMeta =
    breakdown.status === "under"
      ? { label: "Under budget", variant: "success" as const }
      : breakdown.status === "on_track"
        ? { label: "Near budget", variant: "amber" as const }
        : breakdown.status === "over"
          ? { label: "Over budget", variant: "amber" as const }
          : { label: "No target set", variant: "muted" as const };

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center gap-3 rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 text-xs text-text-muted"
      >
        <Badge variant="amber">Estimated · User Input</Badge>
        <span>
          Initial rows are illustrative demo values only — edit them to match your real quotes. Data
          is saved only on this device (<code className="font-mono">localStorage</code>).
        </span>
      </div>

      {/* Trip settings */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Trip setup</CardTitle>
              <CardDescription>
                {breakdown.tripDays} day{breakdown.tripDays === 1 ? "" : "s"} · {breakdown.nights}{" "}
                night{breakdown.nights === 1 ? "" : "s"} · {breakdown.travellersTotal} traveller
                {breakdown.travellersTotal === 1 ? "" : "s"}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleExportCsv}>
                Export CSV
              </Button>
              <Button variant="ghost" size="sm" onClick={handleResetDemo}>
                Reset demo
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs font-medium text-text-label">
            <span>Trip name</span>
            <input
              value={config.tripName}
              onChange={(e) => setConfig((c) => ({ ...c, tripName: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-text-label">
            <span>Departure date</span>
            <input
              type="date"
              value={config.departureDate}
              onChange={(e) => setConfig((c) => ({ ...c, departureDate: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-text-label">
            <span>Return date</span>
            <input
              type="date"
              value={config.returnDate}
              onChange={(e) => setConfig((c) => ({ ...c, returnDate: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-text-label">
            <span>Target budget (INR)</span>
            <input
              type="number"
              min={0}
              value={config.targetBudget}
              onChange={(e) =>
                setConfig((c) => ({ ...c, targetBudget: Math.max(0, Number(e.target.value) || 0) }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-text-label">
            <span>Adults</span>
            <input
              type="number"
              min={1}
              max={100}
              value={config.adults}
              onChange={(e) =>
                setConfig((c) => ({ ...c, adults: Math.max(1, Math.floor(Number(e.target.value) || 1)) }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-text-label">
            <span>Children</span>
            <input
              type="number"
              min={0}
              max={100}
              value={config.children}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  children: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-text-label">
            <span>Child cost factor (0–1)</span>
            <input
              type="number"
              min={0}
              max={1}
              step={0.1}
              value={config.childCostFactor}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  childCostFactor: Math.min(1, Math.max(0, Number(e.target.value) || 0)),
                }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-text-label">
            <span>Display currency {fxDate ? `(${fxDate})` : "(INR)"}</span>
            <select
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code} disabled={code !== "INR" && !fxRates?.[code]}>
                  {code}
                  {code !== "INR" && !fxRates?.[code] ? " (offline)" : ""}
                </option>
              ))}
            </select>
          </label>
        </CardContent>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Grand total</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums text-navy-brand">
              {convert(breakdown.grandTotal)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-text-muted">
            Fixed {convert(breakdown.fixedSubtotal)} + % add-ons{" "}
            {convert(breakdown.percentageAddonsTotal)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Per person</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums text-navy-brand">
              {convert(breakdown.perPerson)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-text-muted">
            Across {breakdown.travellersTotal} traveller{breakdown.travellersTotal === 1 ? "" : "s"}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Per day</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums text-navy-brand">
              {convert(breakdown.perDay)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-text-muted">
            {breakdown.tripDays} inclusive day{breakdown.tripDays === 1 ? "" : "s"}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardDescription>Budget variance</CardDescription>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            </div>
            <CardTitle className="font-mono text-2xl tabular-nums text-navy-brand">
              {breakdown.targetBudget > 0
                ? `${breakdown.varianceAmount > 0 ? "+" : ""}${convert(breakdown.varianceAmount)}`
                : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-text-muted">
            {breakdown.variancePct !== null
              ? `${breakdown.variancePct > 0 ? "+" : ""}${breakdown.variancePct}% vs target`
              : "Set a target budget above"}
          </CardContent>
        </Card>
      </div>

      {/* Quick hidden-cost templates */}
      <Card>
        <CardHeader>
          <CardTitle>Hidden-cost templates</CardTitle>
          <CardDescription>
            Add common overlooked charges in one click, then adjust the amount to match your booking.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {HIDDEN_COST_TEMPLATES.map((tpl, idx) => (
            <Button key={tpl.title} variant="outline" size="sm" onClick={() => handleAddTemplate(idx)}>
              + {tpl.title}
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Breakdown bars */}
      {breakdown.bySection.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Category breakdown</CardTitle>
            {fxAttribution ? (
              <CardDescription>Indicative conversion: {fxAttribution}</CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-3">
            {breakdown.bySection.map((row) => (
              <div key={row.section} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-text-primary">
                    {row.label} ({row.itemCount})
                  </span>
                  <span className="font-mono tabular-nums text-text-muted">
                    {convert(row.total)} · {row.sharePct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.min(100, Math.max(2, row.sharePct))}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Line items + add form */}
      <Card>
        <CardHeader>
          <CardTitle>Itemized expenses ({items.length})</CardTitle>
          <CardDescription>Remove or add any fixed or percentage cost line below.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-navy-brand">
                      {item.title}
                    </span>
                    <Badge variant="neutral">{SECTION_LABELS[item.section]}</Badge>
                    <Badge variant="muted">
                      {item.chargeType === "percentage"
                        ? `${item.unitAmount}% of fixed subtotal`
                        : `${item.billingCycle.replace("_", " ")} · ${item.pricingScope.replace("_", " ")}`}
                    </Badge>
                  </div>
                  {item.notes ? (
                    <p className="mt-1 text-xs text-text-muted">{item.notes}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold tabular-nums text-text-primary">
                    {convert(breakdown.lineTotals[item.id] ?? 0)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                    aria-label={`Remove ${item.title}`}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddItem}
            className="grid grid-cols-1 gap-3 rounded-xl border border-border-subtle bg-surface-elevated p-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <label className="space-y-1 text-xs font-medium text-text-label lg:col-span-2">
              <span>Item name</span>
              <input
                placeholder="e.g. Airport taxi or museum ticket"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Section</span>
              <select
                value={newSection}
                onChange={(e) => setNewSection(e.target.value as ExpenseSection)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
              >
                {SECTION_META.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Type</span>
              <select
                value={newChargeType}
                onChange={(e) => setNewChargeType(e.target.value as ChargeType)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
              >
                <option value="fixed">Fixed (INR)</option>
                <option value="percentage">Percentage (%)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>{newChargeType === "percentage" ? "Percent (%)" : "Unit amount (INR)"}</span>
              <input
                type="number"
                min={0}
                step="any"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Quantity</span>
              <input
                type="number"
                min={0.1}
                step="any"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Billing cycle</span>
              <select
                value={newCycle}
                onChange={(e) => setNewCycle(e.target.value as BillingCycle)}
                disabled={newChargeType === "percentage"}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <option value="one_time">One-time</option>
                <option value="per_day">Per day</option>
                <option value="per_night">Per night</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-text-label">
              <span>Scope</span>
              <select
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as PricingScope)}
                disabled={newChargeType === "percentage"}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-text-primary disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <option value="group">Whole group</option>
                <option value="per_person">Per person</option>
              </select>
            </label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
              <Button type="submit" variant="primary" size="md">
                Add expense line
              </Button>
              {formError ? <span className="text-xs text-red-700">{formError}</span> : null}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
