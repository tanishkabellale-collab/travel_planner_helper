"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlaceDetailPanel } from "./place-detail-panel";
import { ReportForm } from "./report-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PlaceSummary } from "@/lib/types";

interface PlaceDetailClientProps {
  initialPlace: PlaceSummary;
  initialSaved: boolean;
}

export function PlaceDetailClient({
  initialPlace,
  initialSaved,
}: PlaceDetailClientProps) {
  const router = useRouter();
  const [place, setPlace] = useState(initialPlace);
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [reportOpen, setReportOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function refreshPlace() {
    const res = await fetch(`/api/places/${place.id}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data.item) setPlace(data.item);
    }
    router.refresh();
  }

  async function handleToggleSave(placeId: string) {
    setNotice(null);
    const next = !isSaved;
    setIsSaved(next);
    try {
      const res = await fetch(`/api/me/saved/${placeId}`, {
        method: next ? "PUT" : "DELETE",
      });
      if (!res.ok) {
        setIsSaved(!next);
        const data = await res.json().catch(() => null);
        setNotice(data?.error?.message ?? "Please sign in to save places.");
      }
    } catch {
      setIsSaved(!next);
      setNotice("Could not update saved place. Check your connection.");
    }
  }

  return (
    <div className="space-y-4">
      {notice ? (
        <div
          role="status"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--amber)]/50 px-4 py-2 text-[14px] text-[var(--ink)]"
        >
          {notice}
        </div>
      ) : null}

      <PlaceDetailPanel
        place={place}
        isSaved={isSaved}
        onToggleSave={handleToggleSave}
        onReportClick={() => setReportOpen(true)}
        showFullPageLink={false}
      />

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogTitle>Report a change</DialogTitle>
          <DialogDescription>
            Submit an updated observation for {place.name}.
          </DialogDescription>
          <div className="mt-4">
            <ReportForm place={place} onSuccess={refreshPlace} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
