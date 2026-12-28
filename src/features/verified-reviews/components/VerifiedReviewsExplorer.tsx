"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { evaluateReviewTrustSignals } from "@/features/verified-reviews/lib/trust-signals";

const SAMPLE_RECENT_REVIEWS = [
  {
    body: "Step-free ramp at main entrance worked well for our wheelchair.",
    rating: 5,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    body: "Clear signage near the ticket counter and helpful staff.",
    rating: 4,
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
  },
  {
    body: "Good seating near shaded walkway; restroom needs better grab rails.",
    rating: 4,
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
  },
  {
    body: "Evening lighting was clear and staff directed us to the lift.",
    rating: 4,
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
  },
];

export function VerifiedReviewsExplorer() {
  const [body, setBody] = useState(
    "Step-free ramp at main entrance worked well for our wheelchair.",
  );
  const [rating, setRating] = useState(5);
  const [visitDate, setVisitDate] = useState("");
  const [evidenceCount, setEvidenceCount] = useState(0);
  const [userCount24h, setUserCount24h] = useState(1);

  const signals = useMemo(
    () =>
      evaluateReviewTrustSignals({
        rating,
        body,
        visitDate: visitDate || null,
        evidenceCount,
        recentPlaceReviews: SAMPLE_RECENT_REVIEWS,
        userRecentReviewCount24h: userCount24h,
      }),
    [rating, body, visitDate, evidenceCount, userCount24h],
  );

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
      >
        <p className="text-navy-brand">
          <span className="font-semibold">Heuristic Signals Only:</span> Trust checks flag unusual
          patterns for human moderator review — they are never proof a review is fake and never
          trigger automatic bans.
        </p>
        <Badge variant="amber">Prototype Demo</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5 lg:col-span-7">
          <h2 className="text-base font-bold text-text-primary">Test a Review Submission</h2>

          <div className="space-y-1.5">
            <label htmlFor="review-body" className="block text-xs font-semibold text-text-muted">
              Review wording
            </label>
            <textarea
              id="review-body"
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-border-subtle bg-surface p-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="review-rating"
                className="block text-xs font-semibold text-text-muted"
              >
                Rating (1–5)
              </label>
              <select
                id="review-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              >
                {[1, 2, 3, 4, 5].map((r) => (
                  <option key={r} value={r}>
                    {r} / 5
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="visit-date" className="block text-xs font-semibold text-text-muted">
                Visit date (optional)
              </label>
              <input
                id="visit-date"
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="evidence-count"
                className="block text-xs font-semibold text-text-muted"
              >
                Supporting evidence items
              </label>
              <input
                id="evidence-count"
                type="number"
                min={0}
                max={10}
                value={evidenceCount}
                onChange={(e) => setEvidenceCount(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="user-count" className="block text-xs font-semibold text-text-muted">
                Author submissions (24h)
              </label>
              <input
                id="user-count"
                type="number"
                min={1}
                max={20}
                value={userCount24h}
                onChange={(e) => setUserCount24h(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
              />
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-text-primary">Evaluated Trust Signals</h2>
            <Badge variant={signals.length > 0 ? "amber" : "success"}>
              {signals.length} {signals.length === 1 ? "flag" : "flags"}
            </Badge>
          </div>

          {signals.length === 0 ? (
            <p className="rounded-xl border border-border-subtle bg-surface p-4 text-sm text-text-muted">
              No heuristic anomaly signals triggered for this sample submission.
            </p>
          ) : (
            <ul className="space-y-3">
              {signals.map((sig) => (
                <li
                  key={`${sig.signalType}-${sig.severity}`}
                  className="space-y-1 rounded-xl border border-border-subtle bg-surface p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-text-primary">
                      {sig.signalType}
                    </span>
                    <Badge
                      variant={
                        sig.severity === "high"
                          ? "danger"
                          : sig.severity === "medium"
                            ? "amber"
                            : "muted"
                      }
                    >
                      {sig.severity}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-text-muted">{sig.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
