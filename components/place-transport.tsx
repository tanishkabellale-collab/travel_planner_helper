'use client'

import { ArrowRight, Bus, Clock, Info } from 'lucide-react'
import Link from 'next/link'
import { getTransportOptions } from '@/lib/data/transport'
import {
  ROUTE_ACCESS_META,
  TRANSPORT_INFO_TYPE_META,
  TRANSPORT_MODE_LABEL,
} from '@/lib/transport/planner'
import type { RegionId } from '@/lib/types'

interface PlaceTransportProps {
  placeSlug: string
  placeName: string
  regionId: RegionId
}

export function PlaceTransport({ placeSlug, placeName, regionId }: PlaceTransportProps) {
  const allRegionRoutes = getTransportOptions(regionId)
  const matchingRoutes = allRegionRoutes.filter(
    (opt) =>
      opt.destinationPlaceSlug === placeSlug ||
      opt.destination.name.toLowerCase().includes(placeName.toLowerCase().split(' ')[0]),
  )

  return (
    <section
      aria-labelledby="transport-heading"
      className="rounded-3xl border border-sand bg-white p-6 md:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest">
            Feature 19 · Local Transport &amp; Navigation
          </p>
          <h2
            id="transport-heading"
            className="mt-1 font-serif text-2xl font-semibold text-foreground"
          >
            Getting to {placeName}
          </h2>
          <p className="mt-1 text-sm text-clay">
            Published schedules and demo route segments — never presented as live departure feeds.
          </p>
        </div>
        <Link
          href={`/transport?region=${regionId}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-forest px-4 py-2 text-xs font-semibold text-forest transition hover:bg-forest hover:text-ivory"
        >
          Open route planner
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      {matchingRoutes.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-sand bg-ivory-warm/70 p-5 text-sm text-clay">
          <p className="font-medium text-foreground">
            Direct route records for {placeName} are not yet verified.
          </p>
          <p className="mt-1 text-xs">
            Explore regional transit hubs in{' '}
            <Link href={`/transport?region=${regionId}`} className="font-semibold text-forest underline">
              Local Transport ({regionId === 'kerala' ? 'Kerala' : 'Uttar Pradesh'})
            </Link>{' '}
            for nearby stations and accessible drop-off notes.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {matchingRoutes.map((route) => {
            const infoMeta = TRANSPORT_INFO_TYPE_META[route.infoType]
            const accessMeta = ROUTE_ACCESS_META[route.accessibilityStatus]
            return (
              <div
                key={route.id}
                className="rounded-2xl border border-sand bg-ivory-warm/60 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/10 px-3 py-1 text-xs font-semibold text-forest">
                      <Bus className="h-3.5 w-3.5" aria-hidden />
                      {TRANSPORT_MODE_LABEL[route.mode]}
                    </span>
                    <h3 className="font-semibold text-foreground">{route.name}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${accessMeta.chip}`}>
                      {accessMeta.label}
                    </span>
                    <span className="rounded-full border border-sand bg-white px-2.5 py-0.5 text-xs text-clay">
                      {infoMeta.label}
                    </span>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 text-xs text-clay sm:grid-cols-3">
                  <p>
                    <strong className="text-foreground">Operator:</strong> {route.operatorName}
                  </p>
                  <p className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-forest" aria-hidden />
                    <strong className="text-foreground">Est. duration:</strong>{' '}
                    {route.durationMinutes ? `${route.durationMinutes} mins` : 'Unknown'}
                  </p>
                  <p>
                    <strong className="text-foreground">Fare:</strong>{' '}
                    {route.fareNote ?? 'Unknown — verify locally'}
                  </p>
                </div>

                <p className="mt-2 flex items-start gap-1.5 text-xs text-clay">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden />
                  <span>
                    <strong className="text-foreground">Accessibility note:</strong>{' '}
                    {route.accessibilityLimitations} · Source: {route.officialSource} (updated{' '}
                    {route.lastUpdated})
                  </span>
                </p>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
