'use client'

import { Activity, ArrowRight, Clock, Info } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { useApp } from '@/components/app-provider'
import { useFeatureData } from '@/components/feature-data-provider'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  CROWD_DATA_TYPE_META,
  CROWD_LEVEL_META,
  computeCrowdAnalytics,
} from '@/lib/crowd/analytics'
import { getCrowdSummary } from '@/lib/data/crowd'
import type { CrowdLevel } from '@/lib/types'

interface PlaceCrowdProps {
  placeSlug: string
  placeName: string
}

export function PlaceCrowd({ placeSlug, placeName }: PlaceCrowdProps) {
  const { crowdObservations, submitCrowdObservation } = useFeatureData()
  const { pushToast } = useApp()

  const [crowdLevel, setCrowdLevel] = useState<Exclude<CrowdLevel, 'unknown'>>('moderate')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const baseSummary = getCrowdSummary(placeSlug)
  const placeObs = crowdObservations
    .filter((o) => o.placeSlug === placeSlug && o.moderationStatus === 'approved')
    .map((o) => ({
      crowdLevel: o.crowdLevel,
      dataType: 'community_report' as const,
      observedAt: o.observedAt,
      estimatedWaitMinutes: null,
      sourceLabel: 'Approved community observation',
    }))
  const approvedAnalytics = computeCrowdAnalytics(placeObs)

  // Only override demo summary if approved observations exist
  const displayLevel: CrowdLevel =
    approvedAnalytics.sampleCount > 0 ? approvedAnalytics.currentLevel : baseSummary.currentLevel
  const displayType =
    approvedAnalytics.sampleCount > 0 ? approvedAnalytics.dataType : baseSummary.dataType
  const levelMeta = CROWD_LEVEL_META[displayLevel]
  const typeMeta = CROWD_DATA_TYPE_META[displayType]

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const res = submitCrowdObservation({
      placeSlug,
      crowdLevel,
      observedAt: new Date().toISOString(),
      note,
    })
    if (!res.ok) {
      setError(res.error ?? 'Could not submit observation.')
      return
    }
    setNote('')
    pushToast({ tone: 'success', title: 'Crowd observation saved locally (pending moderation)' })
  }

  return (
    <section
      aria-labelledby="crowd-heading"
      className="rounded-3xl border border-sand bg-white p-6 md:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest">
            Feature 13 · Overtourism &amp; Crowd Intelligence
          </p>
          <h2 id="crowd-heading" className="mt-1 font-serif text-2xl font-semibold text-foreground">
            Crowd levels &amp; quieter visiting windows
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${levelMeta.chip}`}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden />
            {levelMeta.label}
          </span>
          <span className="rounded-full border border-sand bg-ivory-warm px-3 py-1 text-xs font-medium text-clay">
            {typeMeta.label}
          </span>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-sand bg-ivory-warm/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-clay">
            Source &amp; Freshness
          </p>
          <p className="mt-1 text-sm font-medium text-foreground">
            {approvedAnalytics.sampleCount > 0
              ? `Aggregated from ${approvedAnalytics.sampleCount} approved community observation(s)`
              : baseSummary.sourceLabel}
          </p>
          <p className="mt-1 text-xs text-clay">
            {typeMeta.description}
            {baseSummary.lastUpdated
              ? ` · Updated ${baseSummary.lastUpdated.slice(0, 10)}`
              : ''}
          </p>
          <p className="mt-2 text-xs text-foreground/85">{baseSummary.forecastNotes}</p>
        </div>

        <div className="rounded-2xl border border-sand bg-ivory-warm/70 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-clay">
            <Clock className="h-3.5 w-3.5 text-forest" aria-hidden />
            Typical windows
          </p>
          <div className="mt-2 space-y-1.5 text-sm">
            <p>
              <span className="font-medium text-foreground">Quieter:</span>{' '}
              <span className="text-clay">
                {(approvedAnalytics.sampleCount > 0
                  ? approvedAnalytics.quietPeriods
                  : baseSummary.quietPeriods
                ).join(', ') || 'Unknown — insufficient observations'}
              </span>
            </p>
            <p>
              <span className="font-medium text-foreground">Busier:</span>{' '}
              <span className="text-clay">
                {(approvedAnalytics.sampleCount > 0
                  ? approvedAnalytics.busyPeriods
                  : baseSummary.busyPeriods
                ).join(', ') || 'Unknown — insufficient observations'}
              </span>
            </p>
            <p className="text-xs text-clay">
              Estimated wait time:{' '}
              {baseSummary.estimatedWaitMinutes !== null
                ? `${baseSummary.estimatedWaitMinutes} mins`
                : 'Unknown (no live queue feed connected)'}
            </p>
          </div>
        </div>
      </div>

      {baseSummary.alternatives.length > 0 && (
        <div className="mt-5 rounded-2xl border border-forest/20 bg-forest/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-forest">
            Quieter alternatives in the same region (based on demo crowd data)
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {baseSummary.alternatives.map((alt) => (
              <Link
                key={alt.slug}
                href={`/places/${alt.slug}`}
                className="group flex items-center justify-between rounded-xl border border-sand bg-white p-3 transition hover:border-forest"
              >
                <div>
                  <p className="font-medium text-foreground group-hover:text-forest">{alt.name}</p>
                  <p className="text-xs text-clay">{alt.reason}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-forest" aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Community crowd observation form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-3 rounded-2xl border border-sand bg-ivory-warm p-5"
      >
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-forest" aria-hidden />
          <h3 className="font-semibold text-foreground">
            Report current crowd level at {placeName}
          </h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="crowd-level-select">Observed crowd level</Label>
            <select
              id="crowd-level-select"
              value={crowdLevel}
              onChange={(e) =>
                setCrowdLevel(e.target.value as Exclude<CrowdLevel, 'unknown'>)
              }
              className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm"
            >
              <option value="low">Low — spacious, easy movement</option>
              <option value="moderate">Moderate — steady flow</option>
              <option value="high">High — busy queues or pathways</option>
              <option value="very_high">Very High — congested</option>
            </select>
          </div>
          <div>
            <Label htmlFor="crowd-note">Short observation (optional)</Label>
            <Textarea
              id="crowd-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="e.g. Gate queue moving smoothly at 8:30 AM"
              className="mt-1 rounded-xl bg-white"
            />
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-clay">
            Community reports require moderation before updating aggregate crowd levels.
          </p>
          <Button type="submit" className="rounded-full bg-forest text-ivory hover:bg-forest-dark">
            Submit crowd report
          </Button>
        </div>
      </form>
    </section>
  )
}
