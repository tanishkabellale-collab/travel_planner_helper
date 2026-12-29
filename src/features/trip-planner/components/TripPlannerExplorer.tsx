"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/StateViews";
import {
  detectTimeOverlaps,
  reorderItems,
  sortItineraryItems,
  sumItineraryEstimatedCost,
} from "@/features/trip-planner/lib/tripPlannerUtils";

interface ItineraryItem {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  estimated_cost: number;
}

const STORAGE_KEY = "safargo_trip_planner_items_v1";

const DEFAULT_ITEMS: ItineraryItem[] = [
  {
    id: "i1",
    title: "Shaniwar Wada Morning Visit",
    start_time: "09:00",
    end_time: "11:00",
    estimated_cost: 200,
  },
  {
    id: "i2",
    title: "Local Lunch Break",
    start_time: "12:30",
    end_time: "13:30",
    estimated_cost: 600,
  },
];

export function TripPlannerExplorer() {
  const [items, setItems] = useState<ItineraryItem[]>(DEFAULT_ITEMS);
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("14:00");
  const [endTime, setEndTime] = useState("16:00");
  const [cost, setCost] = useState(500);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) setItems(parsed as ItineraryItem[]);
      }
    } catch {
      // Ignore storage read errors.
    }
  }, []);

  function persist(next: ItineraryItem[]) {
    setItems(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors.
    }
  }

  function addItem() {
    if (!title.trim()) return;
    const next = sortItineraryItems([
      ...items,
      {
        id: `i-${Date.now()}`,
        title: title.trim(),
        start_time: startTime,
        end_time: endTime,
        estimated_cost: Math.max(0, Number(cost) || 0),
      },
    ]);
    persist(next);
    setTitle("");
  }

  const overlaps = useMemo(
    () => detectTimeOverlaps(items as unknown as Record<string, unknown>[]),
    [items],
  );
  const totalEstimated = useMemo(
    () => sumItineraryEstimatedCost(items as unknown as Record<string, unknown>[]),
    [items],
  );

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
      >
        <p className="text-navy-brand">
          <span className="font-semibold">Local Itinerary Workspace:</span> Powered by the ported{" "}
          <code>tripPlannerUtils</code> engine (overlap detection, sorting, cost totals). Cloud sync
          requires deploying Migration <code>202612290004</code>.
        </p>
        <Badge variant="amber">Saved Locally</Badge>
      </div>

      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-5 md:grid-cols-5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add stop or activity..."
          className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary md:col-span-2"
        />
        <input
          type="time"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          aria-label="Start time"
          className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
        />
        <input
          type="time"
          value={endTime}
          onChange={(e) => setEndTime(e.target.value)}
          aria-label="End time"
          className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
        />
        <Button onClick={addItem}>Add Stop</Button>
        <div className="flex flex-wrap items-center gap-3 md:col-span-5">
          <label className="flex items-center gap-2 text-xs font-semibold text-text-muted">
            <span>Est. Cost (INR):</span>
            <input
              type="number"
              min={0}
              value={cost}
              onChange={(e) => setCost(Math.max(0, Number(e.target.value)))}
              className="w-28 rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-sm text-text-primary"
            />
          </label>
          <Badge variant="navy">Total Est.: ₹{Math.round(totalEstimated)}</Badge>
          {overlaps.length > 0 ? (
            <Badge variant="danger">{overlaps.length} time overlap(s)</Badge>
          ) : (
            <Badge variant="success">No overlaps</Badge>
          )}
        </div>
      </section>

      {items.length === 0 ? (
        <EmptyState
          title="Your itinerary is empty"
          description="Add a stop above to build your day plan and check for overlapping times."
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item, idx) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-4"
            >
              <div className="space-y-1">
                <p className="font-mono text-xs font-semibold text-accent">
                  {item.start_time} – {item.end_time}
                </p>
                <p className="text-sm font-bold text-text-primary">{item.title}</p>
                <p className="font-mono text-xs text-text-muted">Est. ₹{item.estimated_cost}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={idx === 0}
                  onClick={() => persist(reorderItems(items, idx, "up"))}
                >
                  ↑
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={idx === items.length - 1}
                  onClick={() => persist(reorderItems(items, idx, "down"))}
                >
                  ↓
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => persist(items.filter((i) => i.id !== item.id))}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
