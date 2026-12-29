"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  detectDayOverlaps,
  getTripLifecycle,
  reorderDayItems,
  SAMPLE_TRIPS,
  sortDayItems,
  sumItineraryCost,
} from "../lib/planner";
import type { ItineraryCategory, ItineraryItem, ItineraryStatus, PlannerTrip } from "../types";

const STORAGE_KEY = "safargo_trip_planner_v1";
const CATEGORIES: readonly ItineraryCategory[] = [
  "sightseeing",
  "food",
  "transport",
  "accommodation",
  "shopping",
  "adventure",
  "other",
];
const STATUSES: readonly ItineraryStatus[] = ["planned", "in_progress", "completed", "skipped"];

export function TripPlannerExplorer() {
  const [trips, setTrips] = useState<PlannerTrip[]>(() =>
    SAMPLE_TRIPS.map((t) => ({ ...t, items: t.items.map((i) => ({ ...i })) })),
  );
  const [selectedTripId, setSelectedTripId] = useState<string>(SAMPLE_TRIPS[0]?.id ?? "");
  const [hydrated, setHydrated] = useState(false);

  const [newTripName, setNewTripName] = useState("");
  const [newTripDest, setNewTripDest] = useState("");
  const [newDep, setNewDep] = useState("2027-02-01");
  const [newRet, setNewRet] = useState("2027-02-03");

  const [actDay, setActDay] = useState("1");
  const [actTitle, setActTitle] = useState("");
  const [actCat, setActCat] = useState<ItineraryCategory>("sightseeing");
  const [actStart, setActStart] = useState("10:00");
  const [actEnd, setActEnd] = useState("11:30");
  const [actLoc, setActLoc] = useState("");
  const [actCost, setActCost] = useState("0");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTrips(parsed);
          setSelectedTripId(parsed[0].id);
        }
      }
    } catch {
      // Keep clean default sample trip
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, trips]);

  const activeTrip = useMemo(
    () => trips.find((t) => t.id === selectedTripId) ?? trips[0] ?? null,
    [selectedTripId, trips],
  );

  const dayGroups = useMemo(() => {
    if (!activeTrip) return [];
    const map = new Map<number, ItineraryItem[]>();
    for (const item of activeTrip.items) {
      const bucket = map.get(item.dayNumber) ?? [];
      bucket.push(item);
      map.set(item.dayNumber, bucket);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a - b)
      .map(([day, items]) => {
        const sorted = sortDayItems(items);
        return {
          day,
          items: sorted,
          overlaps: detectDayOverlaps(sorted),
          cost: sumItineraryCost(sorted),
        };
      });
  }, [activeTrip]);

  function handleCreateTrip(e: React.FormEvent) {
    e.preventDefault();
    const name = newTripName.trim();
    const dest = newTripDest.trim();
    if (!name || !dest || newRet < newDep) return;
    const created: PlannerTrip = {
      id: `trip-${Date.now()}`,
      name,
      destination: dest,
      departureDate: newDep,
      returnDate: newRet,
      notes: "",
      items: [],
    };
    setTrips((prev) => [created, ...prev]);
    setSelectedTripId(created.id);
    setNewTripName("");
    setNewTripDest("");
  }

  function handleAddActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTrip) return;
    const title = actTitle.trim();
    if (!title) return;
    const dayNumber = Math.max(1, Math.min(366, Math.floor(Number(actDay) || 1)));
    const nextItem: ItineraryItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dayNumber,
      title,
      category: actCat,
      startTime: actStart,
      endTime: actEnd,
      location: actLoc.trim(),
      estimatedCost: Math.max(0, Number(actCost) || 0),
      status: "planned",
      sortOrder: activeTrip.items.filter((i) => i.dayNumber === dayNumber).length,
    };
    setTrips((prev) =>
      prev.map((t) => (t.id === activeTrip.id ? { ...t, items: [...t.items, nextItem] } : t)),
    );
    setActTitle("");
    setActLoc("");
    setActCost("0");
  }

  function handleUpdateItemStatus(itemId: string, status: ItineraryStatus) {
    if (!activeTrip) return;
    setTrips((prev) =>
      prev.map((t) =>
        t.id === activeTrip.id
          ? { ...t, items: t.items.map((i) => (i.id === itemId ? { ...i, status } : i)) }
          : t,
      ),
    );
  }

  function handleReorder(day: number, itemId: string, direction: "up" | "down") {
    if (!activeTrip) return;
    const dayItems = activeTrip.items.filter((i) => i.dayNumber === day);
    const otherItems = activeTrip.items.filter((i) => i.dayNumber !== day);
    const reordered = reorderDayItems(dayItems, itemId, direction);
    setTrips((prev) =>
      prev.map((t) =>
        t.id === activeTrip.id ? { ...t, items: [...otherItems, ...reordered] } : t,
      ),
    );
  }

  function handleDeleteItem(itemId: string) {
    if (!activeTrip) return;
    setTrips((prev) =>
      prev.map((t) =>
        t.id === activeTrip.id ? { ...t, items: t.items.filter((i) => i.id !== itemId) } : t,
      ),
    );
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(trips, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "safargo-trips-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 text-xs text-text-muted"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">Saved on this device</Badge>
          <span>
            Trips are stored privately in <code className="font-mono">localStorage</code>. Export a
            JSON backup before clearing browser storage.
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportJson}>
          Export JSON
        </Button>
      </div>

      {/* Create trip */}
      <Card>
        <CardHeader>
          <CardTitle>Create a new trip</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateTrip} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              placeholder="Trip name (e.g. Hampi 3-Day)"
              value={newTripName}
              onChange={(e) => setNewTripName(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm"
            />
            <input
              placeholder="Destination"
              value={newTripDest}
              onChange={(e) => setNewTripDest(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm"
            />
            <input
              type="date"
              aria-label="Departure date"
              value={newDep}
              onChange={(e) => setNewDep(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm"
            />
            <input
              type="date"
              aria-label="Return date"
              value={newRet}
              onChange={(e) => setNewRet(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm"
            />
            <Button type="submit" variant="primary" size="md">
              Create trip
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Trip tabs */}
      <div className="flex flex-wrap gap-2">
        {trips.map((trip) => {
          const lifecycle = getTripLifecycle(trip);
          const isSelected = activeTrip?.id === trip.id;
          return (
            <button
              key={trip.id}
              type="button"
              onClick={() => setSelectedTripId(trip.id)}
              className={[
                "inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent",
                isSelected
                  ? "border-accent bg-[var(--accent-cta-bg)] text-[var(--accent-cta-text)]"
                  : "border-border-subtle bg-surface text-text-primary hover:bg-surface-elevated",
              ].join(" ")}
            >
              <span>{trip.name}</span>
              <span className="text-[11px] opacity-80 capitalize">({lifecycle})</span>
            </button>
          );
        })}
      </div>

      {/* Active trip itinerary */}
      {activeTrip ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{activeTrip.name}</CardTitle>
                <CardDescription>
                  {activeTrip.destination} · {activeTrip.departureDate} → {activeTrip.returnDate} ·
                  Est. total{" "}
                  <strong className="font-mono tabular-nums text-navy-brand">
                    ₹{sumItineraryCost(activeTrip.items).toLocaleString("en-IN")}
                  </strong>
                </CardDescription>
              </div>
              {trips.length > 1 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const remaining = trips.filter((t) => t.id !== activeTrip.id);
                    setTrips(remaining);
                    setSelectedTripId(remaining[0]?.id ?? "");
                  }}
                >
                  Delete trip
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Add activity */}
            <form
              onSubmit={handleAddActivity}
              className="grid grid-cols-1 gap-3 rounded-xl border border-border-subtle bg-surface-elevated p-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <input
                placeholder="Activity title (e.g. Fort hike)"
                value={actTitle}
                onChange={(e) => setActTitle(e.target.value)}
                className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm sm:col-span-2"
              />
              <select
                value={actCat}
                onChange={(e) => setActCat(e.target.value as ItineraryCategory)}
                aria-label="Category"
                className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm capitalize"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                aria-label="Day number"
                placeholder="Day #"
                value={actDay}
                onChange={(e) => setActDay(e.target.value)}
                className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums"
              />
              <input
                type="time"
                aria-label="Start time"
                value={actStart}
                onChange={(e) => setActStart(e.target.value)}
                className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm"
              />
              <input
                type="time"
                aria-label="End time"
                value={actEnd}
                onChange={(e) => setActEnd(e.target.value)}
                className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm"
              />
              <input
                placeholder="Area / location"
                value={actLoc}
                onChange={(e) => setActLoc(e.target.value)}
                className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 text-sm"
              />
              <input
                type="number"
                min={0}
                placeholder="Est. INR"
                aria-label="Estimated cost INR"
                value={actCost}
                onChange={(e) => setActCost(e.target.value)}
                className="min-h-[44px] rounded-xl border border-border-subtle bg-surface px-3 font-mono text-sm tabular-nums"
              />
              <div className="sm:col-span-2 lg:col-span-4">
                <Button type="submit" variant="primary" size="md">
                  Add activity
                </Button>
              </div>
            </form>

            {dayGroups.length === 0 ? (
              <p className="py-6 text-center text-sm text-text-muted">
                No activities yet. Add your first stop using the form above.
              </p>
            ) : (
              dayGroups.map((group) => (
                <section key={group.day} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-navy-brand">Day {group.day}</h3>
                    <span className="font-mono text-xs tabular-nums text-text-muted">
                      Est. ₹{group.cost.toLocaleString("en-IN")}
                    </span>
                  </div>
                  {group.overlaps.length > 0 ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-amber-brand/40 bg-amber-soft/60 px-3 py-2 text-xs text-text-primary"
                    >
                      Time overlap detected:{" "}
                      {group.overlaps.map((o) => `${o.first} & ${o.second}`).join(", ")}
                    </div>
                  ) : null}
                  <ul className="space-y-2">
                    {group.items.map((item, idx) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-3"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-text-muted tabular-nums">
                              {item.startTime || "--:--"}–{item.endTime || "--:--"}
                            </span>
                            <span className="text-sm font-semibold text-navy-brand">
                              {item.title}
                            </span>
                            <Badge variant="neutral">{item.category}</Badge>
                          </div>
                          <p className="text-xs text-text-muted">
                            {item.location || "Location TBD"} · Est. ₹
                            {item.estimatedCost.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Status for ${item.title}`}
                            value={item.status}
                            onChange={(e) =>
                              handleUpdateItemStatus(item.id, e.target.value as ItineraryStatus)
                            }
                            className="min-h-[36px] rounded-lg border border-border-subtle bg-surface-elevated px-2 text-xs capitalize"
                          >
                            {STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st.replace("_", " ")}
                              </option>
                            ))}
                          </select>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={idx === 0}
                            onClick={() => handleReorder(group.day, item.id, "up")}
                            aria-label={`Move ${item.title} up`}
                          >
                            ↑
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={idx === group.items.length - 1}
                            onClick={() => handleReorder(group.day, item.id, "down")}
                            aria-label={`Move ${item.title} down`}
                          >
                            ↓
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteItem(item.id)}
                          >
                            Remove
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
