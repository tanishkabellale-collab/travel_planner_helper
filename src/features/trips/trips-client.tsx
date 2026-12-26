"use client";

import Link from "next/link";
import { useState } from "react";
import { Briefcase, Calendar, FileText, Plus, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/utils";

interface TripItem {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  created_at: string;
}

export function TripsClient({ initialTrips }: { initialTrips: TripItem[] }) {
  const [trips, setTrips] = useState<TripItem[]>(initialTrips);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          start_date: startDate || null,
          end_date: endDate || null,
          notes: notes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not create trip.");
        return;
      }
      setTrips([data.item, ...trips]);
      setTitle("");
      setStartDate("");
      setEndDate("");
      setNotes("");
    } catch {
      setError("Network error while saving trip.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[960px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
              <Briefcase className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
                My Trips
              </h1>
              <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
                Private itineraries scoped strictly to your account.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/trips/calendar"><Calendar className="h-4 w-4" aria-hidden="true" />Calendar</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/trips/documents"><FileText className="h-4 w-4" aria-hidden="true" />Visas &amp; Docs</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/trips/insurance"><Shield className="h-4 w-4" aria-hidden="true" />Insurance</Link>
            </Button>
          </div>
        </div>
      </div>

      <form onSubmit={handleCreate} className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-4">
        <h2 className="font-heading text-[24px] font-bold text-[var(--maroon)]">Create a trip</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Trip title (e.g. Pune Weekend)"
            aria-label="Trip title"
            className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px]"
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px]"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px]"
          />
        </div>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes or places to verify…"
          aria-label="Trip notes"
          className="w-full rounded-[8px] border border-[var(--border)] bg-white p-3 text-[16px]"
        />
        {error ? <p role="alert" className="text-[14px] text-[var(--danger)]">{error}</p> : null}
        <Button type="submit" variant="primary" disabled={busy}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {busy ? "Saving…" : "Add trip"}
        </Button>
      </form>

      {trips.length === 0 ? (
        <p className="rounded-[16px] border border-[var(--border)] bg-[var(--card)] p-6 text-center text-[16px] text-[var(--ink-muted)]">
          No trips yet. Create your first Pune itinerary above.
        </p>
      ) : (
        <div className="space-y-3">
          {trips.map((t) => (
            <article key={t.id} className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5">
              <h3 className="font-heading text-[24px] font-bold text-[var(--maroon)]">{t.title}</h3>
              <p className="text-[14px] text-[var(--ink-muted)]">
                {t.start_date ? formatShortDate(t.start_date) : "Dates not set"}
                {t.end_date ? ` → ${formatShortDate(t.end_date)}` : ""}
              </p>
              {t.notes ? <p className="mt-2 text-[15px] text-[var(--ink)]">{t.notes}</p> : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
