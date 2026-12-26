"use client";

import { useState } from "react";
import { CheckCircle2, AlertTriangle, Send } from "lucide-react";
import { FACT_KEY_CATALOG, FACT_KEY_MAP } from "@/lib/constants";
import type { PlaceSummary } from "@/lib/types";
import { formatFactValue } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ReportFormProps {
  place: PlaceSummary;
  initialFactKey?: string;
  onSuccess?: () => void;
}

export function ReportForm({
  place,
  initialFactKey,
  onSuccess,
}: ReportFormProps) {
  const defaultKey =
    initialFactKey ??
    place.facts[0]?.key ??
    FACT_KEY_CATALOG[0]?.key ??
    "download_mbps";

  const [factKey, setFactKey] = useState(defaultKey);
  const [rawValue, setRawValue] = useState("");
  const [boolValue, setBoolValue] = useState<"true" | "false">("true");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const meta = FACT_KEY_MAP.get(factKey);
  const existingFact = place.facts.find((f) => f.key === factKey);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    let parsedValue: string | number | boolean | string[];
    if (meta?.inputType === "boolean") {
      parsedValue = boolValue === "true";
    } else if (meta?.inputType === "number") {
      const n = Number(rawValue);
      if (rawValue.trim() === "" || Number.isNaN(n) || n < 0) {
        setError("Please enter a valid number of 0 or greater.");
        return;
      }
      parsedValue = n;
    } else if (meta?.inputType === "list") {
      const arr = rawValue
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (arr.length === 0) {
        setError("Please enter at least one item separated by commas.");
        return;
      }
      parsedValue = arr;
    } else {
      if (!rawValue.trim()) {
        setError("Please enter the updated value you observed.");
        return;
      }
      parsedValue = rawValue.trim();
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          place_id: place.id,
          fact_id: existingFact?.id ?? null,
          fact_key: factKey,
          value: parsedValue,
          note: note.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(
          data?.error?.message ??
            "Your report was not sent. Check your connection and try again."
        );
        return;
      }

      setSubmittedId(data.id ?? "submitted");
      setRawValue("");
      setNote("");
      onSuccess?.();
    } catch {
      setError(
        "Your report was not sent. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedId) {
    return (
      <div className="rounded-[12px] border border-[#B8D7C7] bg-[var(--success-bg)] p-5 text-[var(--ink)]">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[var(--green)]" aria-hidden="true" />
          <div>
            <h3 className="font-heading text-[22px] font-bold text-[var(--green)]">
              Report sent for review
            </h3>
            <p className="mt-1 text-[15px]">
              Thank you! The public fact stays unchanged until an admin verifies
              and approves your report in the Admin Queue.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() => setSubmittedId(null)}
            >
              Send another report
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-3 text-[14px] text-[var(--ink-muted)]">
        <strong className="text-[var(--ink)]">{place.name}</strong> ·{" "}
        {existingFact ? (
          <>
            Current value:{" "}
            <strong className="text-[var(--ink)]">
              {formatFactValue(existingFact.value, existingFact.unit)}
            </strong>{" "}
            ({existingFact.status.replace("_", " ")})
          </>
        ) : (
          "No recorded fact for this key yet."
        )}
      </div>

      <div>
        <label
          htmlFor="report-fact-key"
          className="mb-1.5 block text-[15px] font-semibold text-[var(--ink)]"
        >
          Which fact needs updating?
        </label>
        <select
          id="report-fact-key"
          value={factKey}
          onChange={(e) => {
            setFactKey(e.target.value);
            setRawValue("");
            setError(null);
          }}
          className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px] text-[var(--ink)]"
        >
          {FACT_KEY_CATALOG.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label} {item.unit ? `(${item.unit})` : ""}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="report-fact-value"
          className="mb-1.5 block text-[15px] font-semibold text-[var(--ink)]"
        >
          New observed value {meta?.unit ? `(${meta.unit})` : ""}
        </label>
        {meta?.inputType === "boolean" ? (
          <select
            id="report-fact-value"
            value={boolValue}
            onChange={(e) => setBoolValue(e.target.value as "true" | "false")}
            className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px] text-[var(--ink)]"
          >
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        ) : (
          <input
            id="report-fact-value"
            type={meta?.inputType === "number" ? "number" : "text"}
            step={meta?.inputType === "number" ? "any" : undefined}
            min={meta?.inputType === "number" ? "0" : undefined}
            value={rawValue}
            onChange={(e) => setRawValue(e.target.value)}
            placeholder={meta?.placeholder ?? "Enter updated value"}
            required
            className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70"
          />
        )}
      </div>

      <div>
        <label
          htmlFor="report-note"
          className="mb-1.5 block text-[15px] font-semibold text-[var(--ink)]"
        >
          Short note or how you checked (optional)
        </label>
        <textarea
          id="report-note"
          rows={3}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Example: Tested speed on Sunday afternoon near the window seats."
          className="w-full rounded-[8px] border border-[var(--border)] bg-white p-3 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70"
        />
        <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
          Do not include personal phone numbers, medical details, or private information.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[8px] border border-[#E5B8B4] bg-[var(--danger-bg)] p-3 text-[14px] text-[var(--danger)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[13px] text-[var(--ink-muted)]">
          Reports stay <strong>Pending</strong> until an admin approves them.
        </p>
        <Button type="submit" variant="primary" disabled={submitting}>
          <Send className="h-4 w-4" aria-hidden="true" />
          {submitting ? "Sending…" : "Submit report"}
        </Button>
      </div>
    </form>
  );
}
