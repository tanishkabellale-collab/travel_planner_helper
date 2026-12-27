"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CloseIcon, ExternalLinkIcon } from "@/components/ui/Icons";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { LocalPicksScoreBreakdown } from "@/features/localpicks/components/LocalPicksScoreBreakdown";
import type {
  LocalPickCrowdLevel,
  LocalPickDetailResponse,
  LocalPickReviewerType,
} from "@/features/localpicks/types";
import type { ApiResponse } from "@/types";

interface LocalPicksDetailModalProps {
  experienceId: number | null;
  queryString: string;
  isAuthenticated: boolean;
  onClose: () => void;
  onDataUpdated: () => void;
}

export function LocalPicksDetailModal({
  experienceId,
  queryString,
  isAuthenticated,
  onClose,
  onDataUpdated,
}: LocalPicksDetailModalProps) {
  const [detail, setDetail] = useState<LocalPickDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [crowdLevel, setCrowdLevel] = useState<LocalPickCrowdLevel>("low");
  const [crowdMessage, setCrowdMessage] = useState<string | null>(null);
  const [isSubmittingCrowd, setIsSubmittingCrowd] = useState(false);

  const [reviewerType, setReviewerType] = useState<LocalPickReviewerType>("visitor");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const loadDetail = useCallback(async (id: number, qs: string, signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const url = qs ? `/api/localpicks/${id}?${qs}` : `/api/localpicks/${id}`;
      const res = await fetch(url, { signal, cache: "no-store" });
      const body = (await res.json()) as ApiResponse<LocalPickDetailResponse>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Unable to load experience details." : body.error.message);
      }
      setDetail(body.data);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Unable to load experience details.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (experienceId === null) {
      setDetail(null);
      return;
    }
    const controller = new AbortController();
    void loadDetail(experienceId, queryString, controller.signal);
    return () => controller.abort();
  }, [experienceId, queryString, loadDetail]);

  useEffect(() => {
    if (experienceId === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [experienceId, onClose]);

  if (experienceId === null) {
    return null;
  }

  async function handleSubmitCrowd(e: React.FormEvent) {
    e.preventDefault();
    if (experienceId === null) return;
    setIsSubmittingCrowd(true);
    setCrowdMessage(null);
    try {
      const res = await fetch(`/api/localpicks/${experienceId}/crowd`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level: crowdLevel }),
      });
      const body = (await res.json()) as ApiResponse<unknown>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Failed to submit crowd report." : body.error.message);
      }
      setCrowdMessage("Crowd observation recorded (expires in 30 days).");
      await loadDetail(experienceId, queryString);
      onDataUpdated();
    } catch (err) {
      setCrowdMessage(err instanceof Error ? err.message : "Failed to submit crowd report.");
    } finally {
      setIsSubmittingCrowd(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (experienceId === null) return;
    setIsSubmittingReview(true);
    setReviewMessage(null);
    try {
      const res = await fetch(`/api/localpicks/${experienceId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewerType, rating, comment }),
      });
      const body = (await res.json()) as ApiResponse<unknown>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Failed to submit review." : body.error.message);
      }
      setComment("");
      setReviewMessage("Self-reported review added.");
      await loadDetail(experienceId, queryString);
      onDataUpdated();
    } catch (err) {
      setReviewMessage(err instanceof Error ? err.message : "Failed to submit review.");
    } finally {
      setIsSubmittingReview(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Local Pick experience details"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border-subtle bg-surface-elevated p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-4">
          <div className="min-w-0">
            <p className="font-mono text-xs text-text-muted">Experience #{experienceId}</p>
            <h2 className="mt-1 text-lg font-bold text-navy-brand">
              {detail ? detail.experience.title : "Loading details..."}
            </h2>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close details">
            <CloseIcon className="h-5 w-5" />
          </Button>
        </div>

        <div className="mt-4 space-y-6">
          {isLoading ? <LoadingState label="Loading experience details" rows={4} /> : null}

          {error ? (
            <ErrorState
              title="Details unavailable"
              message={error}
              onRetry={() => void loadDetail(experienceId, queryString)}
            />
          ) : null}

          {detail && !isLoading ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {detail.experience.dataStatus === "verified" ? (
                  <Badge variant="success">Official Source Record</Badge>
                ) : (
                  <Badge variant="muted">Synthetic Demo Record</Badge>
                )}
                {detail.experience.dataStatus !== "verified" ? (
                  <Badge
                    variant={
                      detail.experience.verificationState === "verified"
                        ? "success"
                        : detail.experience.verificationState === "outdated"
                          ? "danger"
                          : "muted"
                    }
                  >
                    {detail.experience.verificationLabel}
                  </Badge>
                ) : null}
                {detail.experience.sensitive ? (
                  <Badge variant="navy">Sensitive Location · Generalized Area Only</Badge>
                ) : null}
              </div>

              {detail.experience.dataStatus === "verified" ? (
                <div className="rounded-xl border border-border-subtle bg-surface p-4 text-xs space-y-1.5">
                  <p className="font-semibold uppercase tracking-wider text-text-muted">
                    Official Source &amp; Verification
                  </p>
                  <p className="text-text-primary">
                    <span className="font-medium">Source:</span>{" "}
                    {detail.experience.sourceUrl ? (
                      <a
                        href={detail.experience.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-accent hover:underline"
                      >
                        {detail.experience.sourceName ?? detail.experience.sourceUrl}
                      </a>
                    ) : (
                      (detail.experience.sourceName ?? "Official directory")
                    )}
                  </p>
                  {detail.experience.address ? (
                    <p className="text-text-primary">
                      <span className="font-medium">Address:</span> {detail.experience.address}
                    </p>
                  ) : null}
                  <p className="text-text-primary">
                    <span className="font-medium">Hours:</span>{" "}
                    {detail.experience.openingHours ?? "Not published online — verify on site"}
                  </p>
                  <p className="text-text-primary">
                    <span className="font-medium">Entry fee:</span>{" "}
                    {detail.experience.costInr !== null
                      ? `₹${detail.experience.costInr}`
                      : detail.experience.costIncludes}
                  </p>
                  {detail.experience.verifiedAt ? (
                    <p className="font-mono text-[11px] text-text-muted">
                      Last verified: {detail.experience.verifiedAt.slice(0, 10)}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-border-subtle bg-surface p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Public Meeting & Guidance
                  </p>
                  <p className="mt-1 text-text-primary">{detail.experience.publicMeeting}</p>
                  <p className="mt-2 text-xs text-text-muted">
                    Off-peak: {detail.experience.offPeak || "Flexible"} · Capacity:{" "}
                    {detail.experience.capacity ?? "Open"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Location Disclosure
                  </p>
                  {detail.experience.sensitive ||
                  detail.experience.publicLatitude === null ||
                  detail.experience.publicLongitude === null ? (
                    <p className="mt-1 text-xs leading-relaxed text-text-primary">
                      Exact coordinates are withheld for sustainability/privacy protection. Display
                      uses generalized {detail.experience.area} neighborhood zone (
                      {detail.experience.areaCentroidLatitude.toFixed(3)},{" "}
                      {detail.experience.areaCentroidLongitude.toFixed(3)}).
                    </p>
                  ) : (
                    <div className="mt-1 space-y-2">
                      <p className="font-mono text-xs text-text-primary">
                        {detail.experience.publicLatitude.toFixed(4)},{" "}
                        {detail.experience.publicLongitude.toFixed(4)}
                      </p>
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${detail.experience.publicLatitude}&mlon=${detail.experience.publicLongitude}#map=16/${detail.experience.publicLatitude}/${detail.experience.publicLongitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                      >
                        <span>View meeting point on OpenStreetMap</span>
                        <ExternalLinkIcon className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <LocalPicksScoreBreakdown
                score={detail.experience.score}
                reason={detail.experience.reason}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <section className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4">
                  <h3 className="text-sm font-semibold text-navy-brand">
                    Crowd Observations ({detail.crowdHistory.length})
                  </h3>
                  {detail.crowdHistory.length === 0 ? (
                    <p className="text-xs text-text-muted">
                      No recent observations recorded. Crowd level is Unknown and scoring
                      renormalizes weights over 0.85.
                    </p>
                  ) : (
                    <ul className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
                      {detail.crowdHistory.slice(0, 6).map((obs) => (
                        <li
                          key={obs.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-surface-elevated px-2.5 py-1.5"
                        >
                          <span className="font-medium capitalize text-text-primary">
                            {obs.level}
                          </span>
                          <span className="font-mono text-[11px] text-text-muted">
                            {obs.observedAt.slice(0, 16).replace("T", " ")}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {isAuthenticated ? (
                    <form
                      onSubmit={handleSubmitCrowd}
                      className="space-y-2 border-t border-border-subtle pt-3"
                    >
                      <label
                        htmlFor="detail-crowd-select"
                        className="block text-xs font-medium text-text-primary"
                      >
                        Report current crowd
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          id="detail-crowd-select"
                          value={crowdLevel}
                          onChange={(e) => setCrowdLevel(e.target.value as LocalPickCrowdLevel)}
                          className="flex-1 rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs text-text-primary"
                        >
                          <option value="low">Low</option>
                          <option value="moderate">Moderate</option>
                          <option value="high">High</option>
                        </select>
                        <Button type="submit" size="sm" isLoading={isSubmittingCrowd}>
                          Submit
                        </Button>
                      </div>
                      {crowdMessage ? <p className="text-xs text-accent">{crowdMessage}</p> : null}
                    </form>
                  ) : (
                    <p className="text-[11px] text-text-muted">
                      Sign in to contribute live crowd observations.
                    </p>
                  )}
                </section>

                <section className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4">
                  <h3 className="text-sm font-semibold text-navy-brand">
                    Reviews ({detail.reviews.length})
                  </h3>
                  <p className="text-[11px] text-text-muted">
                    {detail.experience.reviewSummary.selfReportedDisclaimer}
                  </p>
                  {detail.experience.reviewSummary.lowVolumeNote ? (
                    <p className="text-[11px] font-medium text-amber">
                      {detail.experience.reviewSummary.lowVolumeNote}
                    </p>
                  ) : null}
                  <ul className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
                    {detail.reviews.slice(0, 6).map((rev) => (
                      <li key={rev.id} className="rounded-lg bg-surface-elevated px-2.5 py-1.5">
                        <div className="flex items-center justify-between font-mono text-[11px] text-text-muted">
                          <span className="capitalize">
                            {rev.reviewerType}
                            {rev.reviewerTypeVerified ? " (verified)" : " (self-reported)"}
                          </span>
                          <span>{rev.rating}/5</span>
                        </div>
                        {rev.comment ? (
                          <p className="mt-1 text-text-primary">{rev.comment}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>

                  {isAuthenticated ? (
                    <form
                      onSubmit={handleSubmitReview}
                      className="space-y-2 border-t border-border-subtle pt-3"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          aria-label="Reviewer type"
                          value={reviewerType}
                          onChange={(e) => setReviewerType(e.target.value as LocalPickReviewerType)}
                          className="rounded-lg border border-border-subtle bg-surface-elevated px-2 py-1.5 text-xs"
                        >
                          <option value="visitor">Visitor</option>
                          <option value="local">Local</option>
                        </select>
                        <select
                          aria-label="Rating"
                          value={rating}
                          onChange={(e) => setRating(Number(e.target.value))}
                          className="rounded-lg border border-border-subtle bg-surface-elevated px-2 py-1.5 text-xs"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} / 5
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Optional comment..."
                        maxLength={300}
                        className="w-full rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs"
                      />
                      <Button type="submit" size="sm" isLoading={isSubmittingReview}>
                        Post Review
                      </Button>
                      {reviewMessage ? (
                        <p className="text-xs text-accent">{reviewMessage}</p>
                      ) : null}
                    </form>
                  ) : (
                    <p className="text-[11px] text-text-muted">Sign in to post a review.</p>
                  )}
                </section>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
