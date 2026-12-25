"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { getStatusMeta, POWERMAP_CENTER } from "@/features/powermap/lib/powermap-service";
import type { PowerMapLocation } from "@/features/powermap/types";

interface PowerMapLeafletProps {
  locations: readonly PowerMapLocation[];
  selectedId: string | null;
  onSelect?: (id: string) => void;
  heightClass?: string;
}

function createChargingPin(spot: PowerMapLocation, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 34 : 26;
  const statusMeta = getStatusMeta(spot.reportedStatus);
  const fill = isSelected ? "#EA580C" : "#111111";
  const innerDot = isSelected ? "#FFFFFF" : statusMeta.pinColor;
  const ring = isSelected
    ? "0 0 0 4px rgba(234, 88, 12, 0.28)"
    : "0 2px 6px rgba(17, 17, 17, 0.35)";

  return L.divIcon({
    className: "safargo-powermap-pin",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${fill};border:2.5px solid #ffffff;box-shadow:${ring};display:flex;align-items:center;justify-content:center;"><span style="width:${isSelected ? 10 : 8}px;height:${isSelected ? 10 : 8}px;border-radius:9999px;background:${innerDot};"></span></div>`,
  });
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default function PowerMapLeaflet({
  locations,
  selectedId,
  onSelect,
  heightClass = "h-[360px] lg:h-[640px]",
}: PowerMapLeafletProps) {
  const containerRef = useRef<HTMLElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const map = L.map(container, {
      center: [POWERMAP_CENTER.lat, POWERMAP_CENTER.lng],
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      layerGroup.clearLayers();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) {
      return;
    }

    layerGroup.clearLayers();

    if (locations.length === 0) {
      map.setView([POWERMAP_CENTER.lat, POWERMAP_CENTER.lng], 12);
      return;
    }

    let selectedMarker: L.Marker | null = null;
    const boundsPoints: [number, number][] = [];

    for (const spot of locations) {
      const isSelected = spot.id === selectedId || spot.slug === selectedId;
      const point: [number, number] = [spot.coordinates.lat, spot.coordinates.lng];
      boundsPoints.push(point);

      const statusMeta = getStatusMeta(spot.reportedStatus);
      const marker = L.marker(point, {
        icon: createChargingPin(spot, isSelected),
        title: spot.name,
        zIndexOffset: isSelected ? 500 : 0,
      });

      marker.bindPopup(
        `<div style="min-width:190px;font-family:sans-serif;">
          <p style="margin:0;font-size:11px;color:#EA580C;font-weight:600;">${escapeHtml(spot.category)} · ${escapeHtml(statusMeta.label)} · Demo</p>
          <p style="margin:4px 0 2px;font-size:13px;font-weight:700;color:#111111;">${escapeHtml(spot.name)}</p>
          <p style="margin:0;font-size:12px;color:#52525B;">${escapeHtml(spot.area)} · ${spot.accessType === "free" ? "Free" : "Paid"}</p>
        </div>`,
      );

      marker.on("click", () => {
        onSelectRef.current?.(spot.id);
      });

      marker.addTo(layerGroup);
      if (isSelected) {
        selectedMarker = marker;
      }
    }

    if (selectedMarker) {
      map.panTo(selectedMarker.getLatLng(), { animate: true });
      selectedMarker.openPopup();
    } else if (boundsPoints.length === 1 && boundsPoints[0]) {
      map.setView(boundsPoints[0], 14);
    } else {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 14 });
    }
  }, [locations, selectedId]);

  return (
    <section
      ref={containerRef}
      aria-label="Interactive Pune PowerMap"
      className={[
        "w-full overflow-hidden rounded-2xl border border-border-subtle bg-surface-muted",
        heightClass,
      ].join(" ")}
    />
  );
}
