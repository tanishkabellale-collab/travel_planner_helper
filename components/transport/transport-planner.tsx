'use client'

import { Accessibility, Bus, Clock, Info, MapPin, Navigation } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useMemo, useState } from 'react'
import { useRegion } from '@/components/region-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getTransportOptions } from '@/lib/data/transport'
import {
  ROUTE_ACCESS_META,
  TRANSPORT_INFO_TYPE_META,
  TRANSPORT_MODE_LABEL,
} from '@/lib/transport/planner'
import type { RegionId, TransportMode, TransportOption } from '@/lib/types'

const RouteMap = dynamic(
  () => import('@/components/transport/route-map').then((m) => m.RouteMap),
  { ssr: false },
)

export function TransportPlanner() {
  const { activeDestinationState, setActiveDestinationState } = useRegion()
  const [showAllRegions, setShowAllRegions] = useState(false)
  const regionFilter: RegionId | 'all' = showAllRegions ? 'all' : activeDestinationState
  const [originText, setOriginText] = useState('')
  const [destText, setDestText] = useState('')
  const [modeFilter, setModeFilter] = useState<TransportMode | 'all'>('all')
  const [stepFreeOnly, setStepFreeOnly] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const routes = useMemo(
    () =>
      getTransportOptions(regionFilter, {
        originQuery: originText,
        destinationQuery: destText,
        mode: modeFilter,
        wheelchairOnly: stepFreeOnly,
      }),
    [regionFilter, originText, destText, modeFilter, stepFreeOnly],
  )

  const selectedRoute: TransportOption | null =
    routes.find((r) => r.id === selectedId) ?? routes[0] ?? null

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-sand bg-white p-6 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest">
          Feature 19 · Local Transport &amp; Navigation
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-foreground sm:text-4xl">
          Accessibility-aware local transport
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-clay">
          Compare local metro, ferry, rail, bus and last-mile options across Kerala and Uttar
          Pradesh. Every route clearly labels whether information is a published schedule,
          estimated range, or demo record — live departure APIs are not connected yet.
        </p>

        {/* Controls */}
        <div className="mt-6 grid gap-4 rounded-2xl border border-sand bg-ivory-warm p-4 md:grid-cols-5">
          <div>
            <Label htmlFor="transport-region">Region</Label>
            <select
              id="transport-region"
              value={regionFilter}
              onChange={(e) => {
                const val = e.target.value as RegionId | 'all'
                if (val === 'all') {
                  setShowAllRegions(true)
                } else {
                  setShowAllRegions(false)
                  setActiveDestinationState(val)
                }
              }}
              className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm"
            >
              <option value="kerala">Kerala</option>
              <option value="uttar-pradesh">Uttar Pradesh</option>
              <option value="all">Both regions</option>
            </select>
          </div>
          <div>
            <Label htmlFor="transport-origin">From (hub or area)</Label>
            <Input
              id="transport-origin"
              value={originText}
              onChange={(e) => setOriginText(e.target.value)}
              placeholder="e.g. Kochi, Cantt, Airport"
              className="mt-1 rounded-xl bg-white"
            />
          </div>
          <div>
            <Label htmlFor="transport-dest">To (destination)</Label>
            <Input
              id="transport-dest"
              value={destText}
              onChange={(e) => setDestText(e.target.value)}
              placeholder="e.g. Taj, Fort Kochi, Sarnath"
              className="mt-1 rounded-xl bg-white"
            />
          </div>
          <div>
            <Label htmlFor="transport-mode">Mode</Label>
            <select
              id="transport-mode"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as TransportMode | 'all')}
              className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm"
            >
              <option value="all">All modes</option>
              <option value="metro">Metro</option>
              <option value="ferry">Water Metro / Ferry</option>
              <option value="train">Rail</option>
              <option value="bus">Local Bus</option>
              <option value="auto_rickshaw">Auto-rickshaw</option>
              <option value="taxi">Taxi</option>
              <option value="airport_transfer">Airport Transfer</option>
            </select>
          </div>
          <div className="flex flex-col justify-end">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-sand bg-white px-3 py-2 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                checked={stepFreeOnly}
                onChange={(e) => setStepFreeOnly(e.target.checked)}
                className="h-4 w-4 rounded border-sand"
              />
              <Accessibility className="h-4 w-4 text-forest" aria-hidden />
              Accessible only
            </label>
          </div>
        </div>
      </div>

      {/* Results + Map */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {routes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-sand bg-white p-8 text-center">
              <p className="font-semibold text-foreground">No matching routes found</p>
              <p className="mt-1 text-sm text-clay">
                Try clearing filters or switching between Kerala and Uttar Pradesh. We never
                fabricate missing transit schedules.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOriginText('')
                  setDestText('')
                  setModeFilter('all')
                  setStepFreeOnly(false)
                }}
                className="mt-4 rounded-full"
              >
                Reset filters
              </Button>
            </div>
          ) : (
            routes.map((route) => {
              const infoMeta = TRANSPORT_INFO_TYPE_META[route.infoType]
              const accessMeta = ROUTE_ACCESS_META[route.accessibilityStatus]
              const isSelected = selectedRoute?.id === route.id
              return (
                <article
                  key={route.id}
                  className={`rounded-3xl border p-6 transition ${
                    isSelected
                      ? 'border-forest bg-white shadow-sm'
                      : 'border-sand bg-white hover:border-forest/50'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-semibold text-forest">
                          <Bus className="h-3.5 w-3.5" aria-hidden />
                          {TRANSPORT_MODE_LABEL[route.mode]}
                        </span>
                        <span className="text-xs font-medium uppercase text-clay">
                          {route.regionId === 'kerala' ? 'Kerala' : 'Uttar Pradesh'}
                        </span>
                      </div>
                      <h2 className="mt-1.5 font-serif text-xl font-semibold text-foreground">
                        {route.name}
                      </h2>
                      <p className="text-xs text-clay">{route.operatorName}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium ${accessMeta.chip}`}
                      >
                        {accessMeta.label}
                      </span>
                      <span className="rounded-full border border-sand bg-ivory-warm px-2.5 py-1 text-xs text-clay">
                        {infoMeta.label}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-2 text-xs text-clay sm:grid-cols-3">
                    <p className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-forest" aria-hidden />
                      <span>
                        <strong className="text-foreground">Duration:</strong>{' '}
                        {route.durationMinutes ? `${route.durationMinutes} mins` : 'Unknown'}
                      </span>
                    </p>
                    <p>
                      <strong className="text-foreground">Fare:</strong>{' '}
                      {route.fareNote ?? 'Unknown'}
                    </p>
                    <p>
                      <strong className="text-foreground">Ticket:</strong>{' '}
                      {route.paymentMethod ?? 'Unknown'}
                    </p>
                  </div>

                  {/* Segments */}
                  <ol className="mt-4 space-y-2 border-t border-sand pt-3">
                    {route.segments.map((seg) => (
                      <li
                        key={`${route.id}-seg-${seg.order}`}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <span className="flex items-center gap-1.5 text-foreground">
                          <Navigation className="h-3 w-3 text-forest" aria-hidden />
                          <strong>{seg.order}.</strong> {seg.from.name} → {seg.to.name} (
                          {TRANSPORT_MODE_LABEL[seg.mode]})
                        </span>
                        <span className="text-clay">
                          {seg.durationMinutes ? `${seg.durationMinutes}m` : 'Time unknown'}
                          {seg.walkingMeters ? ` · ${seg.walkingMeters}m walk` : ''}
                        </span>
                      </li>
                    ))}
                  </ol>

                  <p className="mt-3 flex items-start gap-1.5 text-xs text-clay">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden />
                    <span>
                      {route.accessibilityLimitations} Source: {route.officialSource} (updated{' '}
                      {route.lastUpdated}).
                    </span>
                  </p>

                  <div className="mt-4 flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant={isSelected ? 'default' : 'outline'}
                      onClick={() => setSelectedId(route.id)}
                      className={
                        isSelected
                          ? 'rounded-full bg-forest text-ivory hover:bg-forest-dark'
                          : 'rounded-full'
                      }
                    >
                      <MapPin className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      {isSelected ? 'Showing on map' : 'Show on map'}
                    </Button>
                  </div>
                </article>
              )
            })
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="sticky top-24 space-y-4">
            <RouteMap route={selectedRoute} />
            <div className="rounded-2xl border border-sand bg-white p-5 text-xs leading-relaxed text-clay">
              <p className="font-semibold text-foreground">External transit API notice</p>
              <p className="mt-1">
                Live bus/train arrival feeds (e.g. Kochi Open Data / KMRL GTFS-RT, Indian
                Railways IRCTC/NTES, UP State Road Transport) require official API credentials. Until
                configured, Travelerly displays published schedules and demo segments only.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
