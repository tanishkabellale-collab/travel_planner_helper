'use client'

import { useEffect, useMemo } from 'react'
import Link from 'next/link'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { STATUS_META } from '@/lib/accessibility'
import type { AccessibilityStatus, Place } from '@/lib/types'

const PIN_COLOR: Record<AccessibilityStatus, string> = {
  verified: '#2f7a52',
  provider: '#3a6d9c',
  community: '#b98a35',
  'not-verified': '#a08c68',
  unknown: '#9b958a',
  recheck: '#c25a2f',
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}

/** Spreads pins that sit almost on top of each other. */
function offsetFor(place: Place, all: Place[]): [number, number] {
  const near = all.filter((other) => Math.abs(other.coords.lat - place.coords.lat) < 0.03 && Math.abs(other.coords.lng - place.coords.lng) < 0.03)
  const index = near.findIndex((other) => other.slug === place.slug)
  if (near.length < 2) return [0, 0]
  const angle = (index / near.length) * Math.PI * 2
  return [Math.round(Math.cos(angle) * 22), Math.round(Math.sin(angle) * 22)]
}

function pinIcon(place: Place, [dx, dy]: [number, number]): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div class="map-pin" style="background:${PIN_COLOR[place.status]}">${initials(place.name)}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17 - dx, 17 - dy],
    popupAnchor: [dx, dy - 18],
  })
}

function FitBounds({ places, focusSlug }: { places: Place[]; focusSlug?: string }) {
  const map = useMap()

  // Refit only when the set of places changes, not on every re-render.
  const placesKey = places.map((place) => place.slug).join()

  useEffect(() => {
    if (places.length === 0) return
    if (focusSlug) {
      const target = places.find((place) => place.slug === focusSlug)
      if (target) {
        map.setView([target.coords.lat, target.coords.lng], 14, { animate: false })
        return
      }
    }
    if (places.length === 1) {
      map.setView([places[0].coords.lat, places[0].coords.lng], 14, { animate: false })
      return
    }
    const bounds = L.latLngBounds(places.map((place) => [place.coords.lat, place.coords.lng]))
    map.fitBounds(bounds, { padding: [56, 56], maxZoom: 11, animate: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, placesKey, focusSlug])

  return null
}

export default function MapView({
  places,
  focusSlug,
  className,
}: {
  places: Place[]
  focusSlug?: string
  className?: string
}) {
  const center = useMemo<[number, number]>(() => {
    if (focusSlug) {
      const target = places.find((place) => place.slug === focusSlug)
      if (target) return [target.coords.lat, target.coords.lng]
    }
    if (places.length === 1) return [places[0].coords.lat, places[0].coords.lng]
    return [9.75, 76.55]
  }, [places, focusSlug])

  return (
    <div className={`map-shell overflow-hidden rounded-3xl border border-border/80 bg-leaf ${className ?? 'h-[560px] w-full'}`}>
      <MapContainer
        center={center}
        zoom={focusSlug || places.length === 1 ? 14 : 7}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <FitBounds places={places} focusSlug={focusSlug} />
        {places.map((place) => (
          <Marker key={place.slug} position={[place.coords.lat, place.coords.lng]} icon={pinIcon(place, offsetFor(place, places))} title={place.name} alt={place.name}>
            <Popup>
              <div className="w-52">
                <p className="font-display text-base font-semibold text-ink">{place.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{place.area}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold">
                  <span
                    aria-hidden="true"
                    className="inline-block size-2 rounded-full"
                    style={{ background: PIN_COLOR[place.status] }}
                  />
                  {STATUS_META[place.status].label}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/80">{place.tagline}</p>
                <Link
                  href={`/places/${place.slug}`}
                  className="mt-2 inline-block text-xs font-semibold text-forest underline underline-offset-4"
                >
                  View accessibility details
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
