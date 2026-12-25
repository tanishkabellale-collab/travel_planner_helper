"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { formatInrAmount } from "@/features/verified-care/lib/care-pricing";
import { DEFAULT_CARE_ORIGIN } from "@/features/verified-care/lib/care-validation";
import type { RankedCareProvider } from "@/features/verified-care/types";

interface CareLeafletMapProps {
  providers: readonly RankedCareProvider[];
  originLat: number;
  originLng: number;
  selectedId: number | null;
  onSelect?: (id: number) => void;
  heightClass?: string;
}

function getMarkerColors(
  provider: RankedCareProvider,
  isSelected: boolean,
): {
  fill: string;
  dot: string;
} {
  if (isSelected) {
    return { fill: "#EA580C", dot: "#FFFFFF" };
  }
  if (provider.verification.isVerifiedBadgeAllowed) {
    return { fill: "#111111", dot: "#16A34A" };
  }
  if (provider.verification.effectiveStatus === "expired") {
    return { fill: "#111111", dot: "#DC2626" };
  }
  if (provider.verification.effectiveStatus === "pending") {
    return { fill: "#111111", dot: "#F97316" };
  }
  return { fill: "#111111", dot: "#A1A1AA" };
}

function createDoctorPin(provider: RankedCareProvider, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 34 : 26;
  const colors = getMarkerColors(provider, isSelected);
  const ring = isSelected
    ? "0 0 0 4px rgba(234, 88, 12, 0.28)"
    : "0 2px 6px rgba(17, 17, 17, 0.35)";

  return L.divIcon({
    className: "safargo-care-pin",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${colors.fill};border:2.5px solid #ffffff;box-shadow:${ring};display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:700;"><span style="width:${isSelected ? 10 : 8}px;height:${isSelected ? 10 : 8}px;border-radius:9999px;background:${colors.dot};"></span></div>`,
  });
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default function CareLeafletMap({
  providers,
  originLat,
  originLng,
  selectedId,
  onSelect,
  heightClass = "h-[360px] lg:h-[680px]",
}: CareLeafletMapProps) {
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
      center: [DEFAULT_CARE_ORIGIN.lat, DEFAULT_CARE_ORIGIN.lng],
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

    // Draw subtle search anchor pin
    L.circleMarker([originLat, originLng], {
      radius: 7,
      color: "#EA580C",
      weight: 2,
      fillColor: "#FFF7ED",
      fillOpacity: 0.9,
    })
      .bindTooltip("Search origin", { direction: "top" })
      .addTo(layerGroup);

    if (providers.length === 0) {
      map.setView([originLat, originLng], 12);
      return;
    }

    let selectedMarker: L.Marker | null = null;
    const boundsPoints: [number, number][] = [[originLat, originLng]];

    for (const provider of providers) {
      const isSelected = provider.id === selectedId;
      const point: [number, number] = [
        provider.facility.coordinates.lat,
        provider.facility.coordinates.lng,
      ];
      boundsPoints.push(point);

      const marker = L.marker(point, {
        icon: createDoctorPin(provider, isSelected),
        title: `${provider.name} (${provider.specialty.name})`,
        zIndexOffset: isSelected ? 500 : 100 - provider.ranking.rank,
      });

      const feeText = provider.fees.isTotalComplete
        ? `Est. ${formatInrAmount(provider.fees.estimatedTotalInr)}`
        : "Incomplete fee total";

      marker.bindPopup(
        `<div style="min-width:205px;font-family:sans-serif;">
          <p style="margin:0;font-size:11px;color:#EA580C;font-weight:600;">#${provider.ranking.rank} · ${escapeHtml(provider.specialty.name)} · Simulated Data</p>
          <p style="margin:4px 0 2px;font-size:13px;font-weight:700;color:#111111;">${escapeHtml(provider.name)}</p>
          <p style="margin:0;font-size:12px;color:#52525B;">${escapeHtml(provider.facility.name)} (${escapeHtml(provider.facility.area)})</p>
          <p style="margin:4px 0 0;font-size:11px;color:#111111;">${escapeHtml(provider.verification.badgeLabel)} · ${escapeHtml(feeText)}</p>
        </div>`,
      );

      marker.on("click", () => {
        onSelectRef.current?.(provider.id);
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
      map.setView(boundsPoints[0], 13);
    } else {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 13 });
    }
  }, [providers, originLat, originLng, selectedId]);

  return (
    <section
      ref={containerRef}
      aria-label="Interactive Pune Verified Care clinic map"
      className={[
        "w-full overflow-hidden rounded-2xl border border-border-subtle bg-surface-muted",
        heightClass,
      ].join(" ")}
    />
  );
}
