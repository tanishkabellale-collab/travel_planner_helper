"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { Button, LinkButton } from "@/components/ui/Button";
import type { ChargingStatus, PowerMapReport } from "@/features/powermap/types";
import type { ApiResponse } from "@/types";

interface ReportStatusFormProps {
  locationSlug: string;
  isSignedIn: boolean;
}

export function ReportStatusForm({ locationSlug, isSignedIn }: ReportStatusFormProps) {
  const router = useRouter();
  const statusId = useId();
  const portsId = useId();
  const noteId = useId();

  const [status, setStatus] = useState<ChargingStatus>("working");
  const [portsWorkingCount, setPortsWorkingCount] = useState("");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isSignedIn) {
    return (
      <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4 text-sm">
        <p className="font-medium text-navy-brand">Share live outlet condition</p>
        <p className="text-xs leading-relaxed text-text-muted">
          Sign in with your Safar Go account to submit a community charging status report (Working,
          Occupied, or Unknown).
        </p>
        <LinkButton
          href={`/login?next=${encodeURIComponent(`/features/powermap/${locationSlug}`)}`}
          variant="primary"
          size="sm"
        >
          Sign in to report status
        </LinkButton>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await fetch(`/api/powermap/${encodeURIComponent(locationSlug)}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          portsWorkingCount: portsWorkingCount === "" ? null : Number(portsWorkingCount),
          note,
        }),
      });

      const payload = (await response.json()) as ApiResponse<{ report: PowerMapReport }>;
      if (!response.ok || !payload.ok) {
        setErrorMessage(payload.ok ? "Unable to submit status report." : payload.error.message);
        return;
      }

      setNote("");
      setPortsWorkingCount("");
      setSuccessMessage("Thank you — community status report recorded.");
      router.refresh();
    } catch {
      setErrorMessage("Unable to reach the PowerMap reporting service.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-border-subtle bg-surface p-4"
    >
      <div>
        <p className="text-sm font-semibold text-navy-brand">Report Current Charging Status</p>
        <p className="text-xs text-text-muted">
          Submitted reports are labelled as community-reported data.
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="rounded-lg border border-success/30 bg-success-soft px-3 py-2 text-xs font-medium text-success"
        >
          {successMessage}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={statusId} className="block text-xs font-medium text-text-primary">
            Status
          </label>
          <select
            id={statusId}
            value={status}
            onChange={(event) => setStatus(event.target.value as ChargingStatus)}
            className="w-full rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-sm text-text-primary"
          >
            <option value="working">Working</option>
            <option value="occupied">Occupied</option>
            <option value="unknown">Unknown</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={portsId} className="block text-xs font-medium text-text-primary">
            Working ports (optional)
          </label>
          <input
            id={portsId}
            type="number"
            min={0}
            max={100}
            value={portsWorkingCount}
            onChange={(event) => setPortsWorkingCount(event.target.value)}
            placeholder="e.g. 4"
            className="w-full rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-sm text-text-primary"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={noteId} className="block text-xs font-medium text-text-primary">
          Short note (optional)
        </label>
        <textarea
          id={noteId}
          rows={2}
          maxLength={500}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Describe outlet condition, USB-C speed, or seating crowding..."
          className="w-full rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-sm text-text-primary"
        />
      </div>

      <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
        {isSubmitting ? "Submitting..." : "Submit Report"}
      </Button>
    </form>
  );
}
