"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardCheck,
  History,
  XCircle,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import { FACT_KEY_MAP } from "@/lib/constants";
import type { AuditLogRecord, PlaceSummary, PlaceType, ReportRecord } from "@/lib/types";
import { PLACE_TYPE_LABELS } from "@/lib/constants";
import { cn, formatFactValue, formatShortDate } from "@/lib/utils";
import { EmptyState, ErrorState } from "@/components/state-panels";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";

interface AdminQueueClientProps {
  initialReports: ReportRecord[];
  initialAuditLogs: AuditLogRecord[];
  initialPlaces?: PlaceSummary[];
  mode: "demo" | "supabase";
}

export function AdminQueueClient({
  initialReports,
  initialAuditLogs,
  initialPlaces = [],
  mode,
}: AdminQueueClientProps) {
  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [reports, setReports] = useState<ReportRecord[]>(initialReports);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>(initialAuditLogs);
  const [places, setPlaces] = useState<PlaceSummary[]>(initialPlaces);
  const [editId, setEditId] = useState<string>(initialPlaces[0]?.id ?? "");
  const [editName, setEditName] = useState<string>(initialPlaces[0]?.name ?? "");
  const [editAddress, setEditAddress] = useState<string>(initialPlaces[0]?.address ?? "");
  const [editType, setEditType] = useState<PlaceType>(initialPlaces[0]?.type ?? "wifi");
  const [editMsg, setEditMsg] = useState<string | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadQueue = useCallback(async (statusFilter: "pending" | "all") => {
    setError(null);
    try {
      const res = await fetch(`/api/admin/reports?status=${statusFilter}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not load the admin queue.");
        return;
      }
      setReports(data.items ?? []);
      setAuditLogs(data.audit_log ?? []);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
  }, []);

  function handleTabChange(nextTab: "pending" | "all") {
    setTab(nextTab);
    void loadQueue(nextTab);
  }

  async function handleDecision(
    reportId: string,
    decision: "approved" | "rejected"
  ) {
    setBusyId(reportId);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          reason: reasons[reportId]?.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not save your decision.");
        return;
      }

      setFeedback(
        decision === "approved"
          ? "Report approved. The public fact is now Verified and logged in the audit trail."
          : "Report rejected. The public fact remains unchanged."
      );
      await loadQueue(tab);
    } catch {
      setError("Network error while saving review decision.");
    } finally {
      setBusyId(null);
    }
  }

  function selectPlaceToEdit(id: string) {
    setEditId(id);
    setEditMsg(null);
    const p = places.find((x) => x.id === id);
    if (p) {
      setEditName(p.name);
      setEditAddress(p.address ?? "");
      setEditType(p.type);
    }
  }

  async function handleSavePlace(e: React.FormEvent) {
    e.preventDefault();
    if (!editId) return;
    setEditBusy(true);
    setEditMsg(null);
    try {
      const res = await fetch(`/api/admin/places/${editId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          address: editAddress.trim() || null,
          type: editType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditMsg(data?.error?.message ?? "Could not save place changes.");
        return;
      }
      setPlaces((prev) => prev.map((p) => (p.id === editId ? data.item : p)));
      setEditMsg("Place updated and logged in the audit trail.");
      await loadQueue(tab);
    } catch {
      setEditMsg("Network error saving place.");
    } finally {
      setEditBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
              <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-heading text-[32px] font-bold leading-tight text-[var(--maroon)]">
                Admin verification queue
              </h1>
              <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
                Compare previous vs reported facts before anything public changes.{" "}
                {mode === "demo"
                  ? "Demo Mode: allowed on localhost only."
                  : "Supabase Admin RLS enforced."}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleTabChange("pending")}
              className={cn(
                "min-h-[44px] rounded-full border px-4 py-1.5 text-[14px] font-semibold cursor-pointer",
                tab === "pending"
                  ? "border-[var(--maroon)] bg-[var(--maroon)] text-[#FFF8EA]"
                  : "border-[var(--border)] bg-[var(--cream)] text-[var(--ink)]"
              )}
            >
              Pending queue
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("all")}
              className={cn(
                "min-h-[44px] rounded-full border px-4 py-1.5 text-[14px] font-semibold cursor-pointer",
                tab === "all"
                  ? "border-[var(--maroon)] bg-[var(--maroon)] text-[#FFF8EA]"
                  : "border-[var(--border)] bg-[var(--cream)] text-[var(--ink)]"
              )}
            >
              All reports
            </button>
          </div>
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[12px] border border-[#B8D7C7] bg-[var(--success-bg)] px-4 py-3 text-[15px] font-medium text-[var(--green)]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {error ? (
        <ErrorState message={error} onRetry={() => loadQueue(tab)} />
      ) : null}

      {reports.length === 0 ? (
        <EmptyState
          title={
            tab === "pending"
              ? "Queue is clear"
              : "No reports submitted yet"
          }
          message={
            tab === "pending"
              ? "Every submitted report has been reviewed. Submit a change from Explore to test the flow."
              : "Reports submitted by travellers will appear here for review."
          }
        />
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const meta = FACT_KEY_MAP.get(report.fact_key);
            const isPending = report.status === "pending";
            const busy = busyId === report.id;

            return (
              <article
                key={report.id}
                className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/places/${report.place_id}`}
                      className="font-heading text-[24px] font-bold text-[var(--maroon)] hover:underline"
                    >
                      {report.place_name}
                    </Link>
                    <p className="text-[14px] text-[var(--ink-muted)]">
                      Fact: <strong className="text-[var(--ink)]">{meta?.label ?? report.fact_key}</strong>{" "}
                      · Submitted by {report.user_name} on{" "}
                      {formatShortDate(report.created_at)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-3 py-1 text-[13px] font-semibold capitalize",
                      report.status === "approved"
                        ? "border-[#B8D7C7] bg-[var(--success-bg)] text-[var(--green)]"
                        : report.status === "rejected"
                          ? "border-[#E5B8B4] bg-[var(--danger-bg)] text-[var(--danger)]"
                          : "border-[#D8A84E] bg-[var(--amber)]/55 text-[#5E3B00]"
                    )}
                  >
                    {report.status}
                  </span>
                </div>

                {/* Old vs New comparison */}
                <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] p-3">
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Current public value
                    </p>
                    <p className="mt-1 text-[18px] font-bold text-[var(--ink)] tabular-nums">
                      {formatFactValue(report.previous_value, meta?.unit)}
                    </p>
                    <div className="mt-1.5">
                      <StatusBadge status={report.previous_status} />
                    </div>
                  </div>
                  <ArrowRight
                    className="mx-auto h-5 w-5 text-[var(--maroon)] rotate-90 sm:rotate-0"
                    aria-hidden="true"
                  />
                  <div className="rounded-[12px] border border-[var(--gold)] bg-[#FFF4D6] p-3">
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--maroon)]">
                      Proposed value
                    </p>
                    <p className="mt-1 text-[18px] font-bold text-[var(--ink)] tabular-nums">
                      {formatFactValue(report.value, meta?.unit)}
                    </p>
                    <p className="mt-1.5 text-[12px] text-[var(--ink-muted)]">
                      Becomes Verified if approved
                    </p>
                  </div>
                </div>

                {report.note ? (
                  <p className="rounded-[8px] border border-[var(--border-subtle)] bg-white/80 px-3 py-2 text-[15px] text-[var(--ink)]">
                    <strong>Note:</strong> {report.note}
                  </p>
                ) : null}

                {report.decision_reason ? (
                  <p className="text-[14px] text-[var(--ink-muted)]">
                    <strong>Reviewer reason:</strong> {report.decision_reason}
                  </p>
                ) : null}

                {isPending ? (
                  <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                    <label className="block">
                      <span className="text-[14px] font-semibold text-[var(--ink)]">
                        Reason or check reference (optional)
                      </span>
                      <input
                        type="text"
                        value={reasons[report.id] ?? ""}
                        onChange={(e) =>
                          setReasons((prev) => ({
                            ...prev,
                            [report.id]: e.target.value,
                          }))
                        }
                        placeholder="Example: Confirmed by phone or on-site visit."
                        className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[15px] text-[var(--ink)]"
                      />
                    </label>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        variant="primary"
                        disabled={busy}
                        onClick={() => handleDecision(report.id, "approved")}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        {busy ? "Saving…" : "Approve & verify"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => handleDecision(report.id, "rejected")}
                      >
                        <XCircle className="h-4 w-4 text-[var(--danger)]" aria-hidden="true" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {/* Place Editor */}
      {places.length > 0 ? (
        <section className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 space-y-4">
          <h2 className="font-heading text-[24px] font-bold text-[var(--maroon)]">
            Place editor
          </h2>
          <form onSubmit={handleSavePlace} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-[14px] font-semibold">Select place</span>
              <select
                value={editId}
                onChange={(e) => selectPlaceToEdit(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[15px] text-[var(--ink)]"
              >
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.is_demo ? "Demo" : "OSM"})
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[14px] font-semibold">Name</span>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[15px] text-[var(--ink)]"
              />
            </label>
            <label className="block">
              <span className="text-[14px] font-semibold">Type</span>
              <select
                value={editType}
                onChange={(e) => setEditType(e.target.value as PlaceType)}
                className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[15px] text-[var(--ink)]"
              >
                {Object.entries(PLACE_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[14px] font-semibold">Address</span>
              <input
                type="text"
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[15px] text-[var(--ink)]"
              />
            </label>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              <Button type="submit" variant="primary" disabled={editBusy}>
                {editBusy ? "Saving…" : "Save place"}
              </Button>
              {editMsg ? (
                <p role="status" className="text-[14px] font-medium text-[var(--ink)]">
                  {editMsg}
                </p>
              ) : null}
            </div>
          </form>
        </section>
      ) : null}

      {/* Audit Log */}
      <section className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5">
        <h2 className="flex items-center gap-2 font-heading text-[24px] font-bold text-[var(--maroon)]">
          <History className="h-5 w-5" aria-hidden="true" />
          Audit log
        </h2>
        {auditLogs.length === 0 ? (
          <p className="mt-2 flex items-center gap-2 text-[15px] text-[var(--ink-muted)]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            No admin changes logged yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
            {auditLogs.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14px]"
              >
                <span className="font-semibold text-[var(--ink)]">
                  {entry.action} · <span className="font-normal text-[var(--ink-muted)]">{entry.table_name}</span>
                </span>
                <span className="text-[var(--ink-muted)] tabular-nums">
                  {formatShortDate(entry.at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
