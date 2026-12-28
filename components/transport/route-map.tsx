'use client'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet'
import type { TransportOption } from '@/lib/types'

const stopIcon = L.divIcon({
  className: 'travelerly-route-pin',
  html: '<span style="display:block;width:14px;height:14px;border-radius:9999px;background:#356B4A;border:2px solid #FFFEF8;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></span>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
})

interface RouteMapProps {
  route: TransportOption | null
}

export function RouteMap({ route }: RouteMapProps) {
  if (!route) {
    return (
      <div className="flex h-72 items-center justify-center rounded-2xl border border-sand bg-ivory-warm text-sm text-clay">
        Select a transport route to preview stops and walking transfers on the map.
      </div>
    )
  }

  const points: [number, number][] = []
  const stops = [route.origin, ...route.segments.map((s) => s.to)]
  for (const s of stops) {
    if (!points.some(([lat, lng]) => lat === s.lat && lng === s.lng)) {
      points.push([s.lat, s.lng])
    }
  }

  const center = points[0] ?? [9.9693, 76.2917]

  return (
    <div className="overflow-hidden rounded-2xl border border-sand bg-white">
      <div className="h-72 w-full">
        <MapContainer
          key={route.id}
          center={center}
          zoom={12}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {points.length > 1 && (
            <Polyline positions={points} pathOptions={{ color: '#356B4A', weight: 4 }} />
          )}
          {stops.map((stop, idx) => (
            <Marker key={`${stop.id}-${idx}`} position={[stop.lat, stop.lng]} icon={stopIcon}>
              <Popup>
                <div className="text-xs">
                  <p className="font-semibold">{stop.name}</p>
                  <p className="text-stone-600">{stop.area}</p>
                  <p className="mt-1">{stop.accessibilityNotes}</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
      <div className="border-t border-sand bg-ivory-warm/70 px-4 py-2 text-xs text-clay">
        Map shows approximate hub coordinates for <strong>{route.name}</strong> ({route.segments.length}{' '}
        segment{route.segments.length === 1 ? '' : 's'}).
      </div>
    </div>
  )
}
