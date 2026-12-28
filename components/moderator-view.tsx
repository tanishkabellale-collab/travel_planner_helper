'use client'

import { Check, HelpCircle, ShieldAlert, X } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '@/components/app-provider'
import { useFeatureData } from '@/components/feature-data-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ModerationStatus } from '@/lib/types'

export function ModeratorView() {
  const { reports } = useApp()
  const {
    reviews,
    crowdObservations,
    safetyReports,
    moderateReview,
    moderateCrowdObservation,
    moderateSafetyReport,
  } = useFeatureData()

  const [noteById, setNoteById] = useState<Record<string, string>>({})

  const getNote = (id: string) => noteById[id] ?? ''
  const setNote = (id: string, val: string) =>
    setNoteById((prev) => ({ ...prev, [id]: val }))

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <section className="rounded-3xl border border-sand bg-white p-6 md:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest">
          <ShieldAlert className="h-4 w-4" aria-hidden />
          Human-in-the-loop Moderation Workspace (Demo)
        </div>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-foreground sm:text-4xl">
          Moderation &amp; trust review queue
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-clay">
          Review flagged reviews, community crowd observations, safety reports, and accessibility
          submissions. In production, access is restricted to moderator/admin roles via Supabase
          RLS and server-side checks.
        </p>
      </section>

      {/* Reviews Queue */}
      <section className="rounded-3xl border border-sand bg-white p-6">
        <h2 className="font-serif text-2xl font-semibold text-foreground">
          Review trust queue ({reviews.length})
        </h2>
        <div className="mt-4 space-y-3">
          {reviews.length === 0 ? (
            <p className="text-sm text-clay">No reviews submitted in this session yet.</p>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-sand bg-ivory-warm/70 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-foreground">
                    {rev.title} ({rev.rating}/5) —{' '}
                    <span className="font-normal text-clay">{rev.placeSlug}</span>
                  </p>
                  <span className="rounded-full border border-sand bg-white px-2.5 py-0.5 text-xs capitalize">
                    {rev.moderationStatus.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-foreground/85">{rev.body}</p>
                {rev.signals.length > 0 && (
                  <p className="mt-1 text-xs font-medium text-amber-900">
                    Signals: {rev.signals.map((s) => s.reason).join(' · ')}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Input
                    value={getNote(rev.id)}
                    onChange={(e) => setNote(rev.id, e.target.value)}
                    placeholder="Optional moderator note..."
                    className="h-8 max-w-xs rounded-full bg-white text-xs"
                  />
                  {(
                    [
                      ['approved', 'Approve', Check],
                      ['needs_clarification', 'Clarify', HelpCircle],
                      ['rejected', 'Reject', X],
                    ] as [ModerationStatus, string, typeof Check][]
                  ).map(([status, label, Icon]) => (
                    <Button
                      key={status}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        moderateReview(rev.id, status, rev.hasEvidence && status === 'approved', getNote(rev.id))
                      }
                      className="h-8 rounded-full text-xs"
                    >
                      <Icon className="mr-1 h-3 w-3" aria-hidden />
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Crowd Observations Queue */}
      <section className="rounded-3xl border border-sand bg-white p-6">
        <h2 className="font-serif text-2xl font-semibold text-foreground">
          Community crowd observations ({crowdObservations.length})
        </h2>
        <div className="mt-4 space-y-3">
          {crowdObservations.length === 0 ? (
            <p className="text-sm text-clay">No crowd observations submitted yet.</p>
          ) : (
            crowdObservations.map((obs) => (
              <div
                key={obs.id}
                className="rounded-2xl border border-sand bg-ivory-warm/70 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-foreground">
                    {obs.placeSlug} — <span className="capitalize">{obs.crowdLevel.replace('_', ' ')}</span>
                  </p>
                  <span className="rounded-full border border-sand bg-white px-2.5 py-0.5 text-xs capitalize">
                    {obs.moderationStatus.replace('_', ' ')}
                  </span>
                </div>
                {obs.note && <p className="mt-1 text-xs text-clay">{obs.note}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => moderateCrowdObservation(obs.id, 'approved', 'Approved in demo')}
                    className="h-8 rounded-full text-xs"
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => moderateCrowdObservation(obs.id, 'rejected', 'Rejected in demo')}
                    className="h-8 rounded-full text-xs"
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Safety Reports & Accessibility Reports */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-3xl border border-sand bg-white p-6">
          <h2 className="font-serif text-xl font-semibold text-foreground">
            Safety reports ({safetyReports.length})
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {safetyReports.length === 0 ? (
              <p className="text-clay">No safety reports submitted.</p>
            ) : (
              safetyReports.map((sr) => (
                <div key={sr.id} className="rounded-xl border border-sand bg-ivory-warm/60 p-3">
                  <p className="font-semibold text-foreground">
                    {sr.reason} ({sr.targetId})
                  </p>
                  <p className="mt-1 text-clay">{sr.details}</p>
                  <div className="mt-2 flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => moderateSafetyReport(sr.id, 'approved', 'Reviewed')}
                      className="h-7 rounded-full text-xs"
                    >
                      Mark reviewed
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-sand bg-white p-6">
          <h2 className="font-serif text-xl font-semibold text-foreground">
            Accessibility reports ({reports.length})
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {reports.length === 0 ? (
              <p className="text-clay">No accessibility reports submitted yet.</p>
            ) : (
              reports.map((rep) => (
                <div key={rep.id} className="rounded-xl border border-sand bg-ivory-warm/60 p-3">
                  <p className="font-semibold text-foreground">
                    {rep.reference} · {rep.placeSlug}
                  </p>
                  <p className="mt-1 text-clay">{rep.description}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
