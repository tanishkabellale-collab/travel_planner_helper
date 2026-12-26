"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, LinkButton } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type {
  LocalPickHostSubmissionRecord,
  LocalPickSavedExperienceItem,
} from "@/features/localpicks/types";
import type { ApiResponse } from "@/types";

interface LocalPicksHostPanelProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  savedIds: ReadonlySet<number>;
  onSelectExperience: (id: number) => void;
  onUnsave: (experienceId: number) => Promise<void>;
}

export function LocalPicksHostPanel({
  isAuthenticated,
  isAdmin,
  savedIds,
  onSelectExperience,
  onUnsave,
}: LocalPicksHostPanelProps) {
  const [activeTab, setActiveTab] = useState<"saved" | "submissions">("saved");
  const [savedItems, setSavedItems] = useState<LocalPickSavedExperienceItem[]>([]);
  const [submissions, setSubmissions] = useState<LocalPickHostSubmissionRecord[]>([]);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Host submission form state
  const [hostId, setHostId] = useState("1");
  const [title, setTitle] = useState("");
  const [area, setArea] = useState("Pune");
  const [costInr, setCostInr] = useState("400");
  const [durationMin, setDurationMin] = useState("60");
  const [publicMeeting, setPublicMeeting] = useState("");
  const [offPeak, setOffPeak] = useState("Weekday mornings");
  const [evidenceSummary, setEvidenceSummary] = useState("");
  const [sensitive, setSensitive] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Admin review notes keyed by submission ID
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const [adminMessage, setAdminMessage] = useState<string | null>(null);

  const refreshSaved = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setPanelError(null);
    try {
      const res = await fetch("/api/localpicks/saved", { cache: "no-store" });
      const body = (await res.json()) as ApiResponse<{ saved: LocalPickSavedExperienceItem[] }>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Unable to load saved picks." : body.error.message);
      }
      setSavedItems(body.data.saved);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : "Unable to load saved picks.");
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const refreshSubmissions = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setPanelError(null);
    try {
      const res = await fetch("/api/localpicks/submissions", { cache: "no-store" });
      const body = (await res.json()) as ApiResponse<{
        submissions: LocalPickHostSubmissionRecord[];
      }>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Unable to load submissions." : body.error.message);
      }
      setSubmissions(body.data.submissions);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : "Unable to load submissions.");
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  // Re-sync saved tab when parent bookmark count changes
  const savedCount = savedIds.size;
  useEffect(() => {
    if (!isAuthenticated || savedCount < 0) return;
    if (activeTab === "saved") {
      void refreshSaved();
    } else {
      void refreshSubmissions();
    }
  }, [activeTab, isAuthenticated, savedCount, refreshSaved, refreshSubmissions]);

  async function handleCreateSubmission(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitMessage(null);
    try {
      const res = await fetch("/api/localpicks/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hostId: Number(hostId),
          title,
          area,
          description: "",
          costInr: Number(costInr),
          durationMin: Number(durationMin),
          sensitive,
          publicMeeting,
          offPeak,
          capacity: 12,
          evidenceSummary,
        }),
      });
      const body = (await res.json()) as ApiResponse<{
        submission: LocalPickHostSubmissionRecord;
      }>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Submission failed." : body.error.message);
      }
      setTitle("");
      setEvidenceSummary("");
      setSubmitMessage(`Pending submission #${body.data.submission.id} queued for admin review.`);
      await refreshSubmissions();
    } catch (err) {
      setSubmitMessage(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAdminReview(id: number, status: "approved" | "rejected") {
    setAdminMessage(null);
    try {
      const res = await fetch(`/api/localpicks/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewerNotes:
            reviewNotes[id]?.trim() ||
            (status === "approved"
              ? "Approved by admin; host verification and publishing remain separate."
              : "Insufficient evidence provided."),
        }),
      });
      const body = (await res.json()) as ApiResponse<unknown>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Review update failed." : body.error.message);
      }
      setAdminMessage(`Submission #${id} marked ${status}.`);
      await refreshSubmissions();
    } catch (err) {
      setAdminMessage(err instanceof Error ? err.message : "Review update failed.");
    }
  }

  if (!isAuthenticated) {
    return (
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface-elevated p-6">
        <div className="min-w-0 space-y-1">
          <h2 className="text-base font-semibold text-navy-brand">
            Saved Picks, Preferences & Host Submissions
          </h2>
          <p className="text-sm text-text-muted">
            Sign in with Supabase Auth to save favorite picks, persist preferences, submit crowd
            reports, or submit a host listing for admin review.
          </p>
        </div>
        <LinkButton href="/login?redirect=/features/localpicks" variant="primary" size="sm">
          Sign in to unlock
        </LinkButton>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={activeTab === "saved" ? "primary" : "outline"}
            size="sm"
            onClick={() => setActiveTab("saved")}
          >
            Saved Picks ({savedIds.size})
          </Button>
          <Button
            variant={activeTab === "submissions" ? "primary" : "outline"}
            size="sm"
            onClick={() => setActiveTab("submissions")}
          >
            {isAdmin ? "Host Submissions & Admin Review" : "Host Submissions"}
          </Button>
        </div>
        {isAdmin ? <Badge variant="accent">Admin Review Enabled</Badge> : null}
      </div>

      {panelError ? <p className="text-xs font-medium text-danger">{panelError}</p> : null}

      {activeTab === "saved" ? (
        isLoading ? (
          <p className="text-xs text-text-muted">Loading saved picks...</p>
        ) : savedItems.length === 0 ? (
          <p className="text-sm text-text-muted">
            No saved picks yet. Use &ldquo;Save pick&rdquo; on any approved listing above to
            bookmark it to your personal itinerary.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedItems.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-navy-brand">
                    {item.experience?.title ?? `Experience #${item.experienceId}`}
                  </p>
                  <p className="mt-1 font-mono text-xs text-text-muted">
                    {item.experience ? `${item.experience.area} · ₹${item.experience.costInr}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSelectExperience(item.experienceId)}
                  >
                    View
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void onUnsave(item.experienceId)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form onSubmit={handleCreateSubmission} className="space-y-3">
            <h3 className="text-sm font-semibold text-navy-brand">Submit Pending Listing</h3>
            <p className="text-xs text-text-muted">
              Only profiles owned by your account can submit. Submissions remain{" "}
              <code>pending</code> until separately reviewed by an administrator.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Host Profile ID"
                type="number"
                min={1}
                value={hostId}
                onChange={(e) => setHostId(e.target.value)}
                required
              />
              <Input label="Area" value={area} onChange={(e) => setArea(e.target.value)} required />
            </div>
            <Input
              label="Experience title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Neighborhood Loom Demo"
              required
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Cost (INR / person)"
                type="number"
                min={0}
                value={costInr}
                onChange={(e) => setCostInr(e.target.value)}
                required
              />
              <Input
                label="Duration (min)"
                type="number"
                min={15}
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                required
              />
            </div>
            <Input
              label="Public meeting spot"
              value={publicMeeting}
              onChange={(e) => setPublicMeeting(e.target.value)}
              placeholder="e.g. Main market entrance"
            />
            <Input
              label="Off-peak guidance"
              value={offPeak}
              onChange={(e) => setOffPeak(e.target.value)}
            />
            <Input
              label="Verification evidence summary"
              value={evidenceSummary}
              onChange={(e) => setEvidenceSummary(e.target.value)}
              placeholder="Describe local registration or community reference"
              required
            />
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-text-primary">
              <input
                type="checkbox"
                checked={sensitive}
                onChange={(e) => setSensitive(e.target.checked)}
                className="h-4 w-4 rounded border-border-subtle accent-accent"
              />
              <span>Sensitive location (withhold public pinpoint coordinates)</span>
            </label>
            <div className="pt-1">
              <Button type="submit" size="sm" isLoading={isSubmitting}>
                Submit for Review
              </Button>
            </div>
            {submitMessage ? (
              <p className="text-xs font-medium text-accent">{submitMessage}</p>
            ) : null}
          </form>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-navy-brand">
              Submission Queue ({submissions.length})
            </h3>
            {adminMessage ? (
              <p className="text-xs font-medium text-accent">{adminMessage}</p>
            ) : null}
            {submissions.length === 0 ? (
              <p className="text-xs text-text-muted">No submissions visible for your account.</p>
            ) : (
              <ul className="space-y-3">
                {submissions.map((sub) => (
                  <li
                    key={sub.id}
                    className="space-y-2 rounded-xl border border-border-subtle bg-surface p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-navy-brand">
                        #{sub.id} ·{" "}
                        {typeof sub.details.title === "string"
                          ? sub.details.title
                          : `Host #${sub.hostId}`}
                      </span>
                      <Badge
                        variant={
                          sub.status === "approved"
                            ? "success"
                            : sub.status === "rejected"
                              ? "danger"
                              : "amber"
                        }
                      >
                        {sub.status}
                      </Badge>
                    </div>
                    {sub.reviewerNotes ? (
                      <p className="text-text-muted">Notes: {sub.reviewerNotes}</p>
                    ) : null}
                    {isAdmin && sub.status === "pending" ? (
                      <div className="space-y-2 border-t border-border-subtle pt-2">
                        <input
                          type="text"
                          value={reviewNotes[sub.id] ?? ""}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          placeholder="Reviewer notes (required for rejection)"
                          className="w-full rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => void handleAdminReview(sub.id, "approved")}
                          >
                            Approve Submission
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleAdminReview(sub.id, "rejected")}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
