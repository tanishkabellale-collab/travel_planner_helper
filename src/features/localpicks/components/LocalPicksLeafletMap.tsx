"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { DEFAULT_LOCALPICKS_ORIGIN } from "@/features/localpicks/lib/localpicks-constants";
import type { LocalPickPublicExperience } from "@/features/localpicks/types";

interface LocalPicksLeafletMapProps {
  experiences: readonly LocalPickPublicExperience[];
  originLat: number;
  originLng: number;
  selectedId: number | null;
  onSelect?: (id: number) => void;
  heightClass?: string;
}

function getMarkerColors(
  exp: LocalPickPublicExperience,
  isSelected: boolean,
): { fill: string; dot: string } {
  if (isSelected) {
    return { fill: "#EA580C", dot: "#FFFFFF" };
  }
  if (exp.verificationState === "verified") {
    return { fill: "#111111", dot: "#16A34A" };
  }
  if (exp.verificationState === "outdated") {
    return { fill: "#111111", dot: "#DC2626" };
  }
  return { fill: "#111111", dot: "#A1A1AA" };
}

function createExperiencePin(exp: LocalPickPublicExperience, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 34 : 26;
  const colors = getMarkerColors(exp, isSelected);
  const ring = isSelected
    ? "0 0 0 4px rgba(234, 88, 12, 0.28)"
    : "0 2px 6px rgba(17, 17, 17, 0.35)";

  return L.divIcon({
    className: "safargo-localpicks-pin",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${colors.fill};border:2.5px solid #ffffff;box-shadow:${ring};display:flex;align-items:center;justify-content:center;"><span style="width:${isSelected ? 10 : 8}px;height:${isSelected ? 10 : 8}px;border-radius:9999px;background:${colors.dot};"></span></div>`,
  });
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default function LocalPicksLeafletMap({
  experiences,
  originLat,
  originLng,
  selectedId,
  onSelect,
  heightClass = "h-[380px] lg:h-[680px]",
}: LocalPicksLeafletMapProps) {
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
      center: [DEFAULT_LOCALPICKS_ORIGIN.lat, DEFAULT_LOCALPICKS_ORIGIN.lng],
      zoom: 11,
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

    // Search origin marker
    L.circleMarker([originLat, originLng], {
      radius: 7,
      color: "#EA580C",
      weight: 2,
      fillColor: "#FFFFFF",
      fillOpacity: 1,
    })
      .bindPopup(
        `<div style="font-size:12px;"><strong>Search origin</strong><br/>${originLat.toFixed(4)}, ${originLng.toFixed(4)}</div>`,
      )
      .addTo(layerGroup);

    const bounds: L.LatLngTuple[] = [[originLat, originLng]];

    for (const exp of experiences) {
      const isSelected = exp.id === selectedId;

      if (exp.sensitive || exp.publicLatitude === null || exp.publicLongitude === null) {
        // Sensitive locations MUST NEVER render a pinpoint marker: render a generalized area circle only.
        const areaCircle = L.circle([exp.areaCentroidLatitude, exp.areaCentroidLongitude], {
          radius: 750,
          color: isSelected ? "#EA580C" : "#111111",
          weight: isSelected ? 2.5 : 1.5,
          dashArray: "6 4",
          fillColor: isSelected ? "#EA580C" : "#52525B",
          fillOpacity: isSelected ? 0.2 : 0.12,
        });

        areaCircle.bindPopup(
          `<div style="font-size:12px;line-height:1.45;">
            <strong>${escapeHtml(exp.title)}</strong><br/>
            <span>${escapeHtml(exp.area)} · Approx. area only (sensitive location)</span><br/>
            <span>Score ${exp.score.totalScore.toFixed(1)} · Crowd: ${escapeHtml(exp.crowdLevel)}</span>
          </div>`,
        );

        areaCircle.on("click", () => {
          onSelectRef.current?.(exp.id);
        });

        areaCircle.addTo(layerGroup);
        bounds.push([exp.areaCentroidLatitude, exp.areaCentroidLongitude]);
        if (isSelected) {
          areaCircle.openPopup();
        }
        continue;
      }

      const marker = L.marker([exp.publicLatitude, exp.publicLongitude], {
        icon: createExperiencePin(exp, isSelected),
        title: exp.title,
      });

      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.45;">
          <strong>${escapeHtml(exp.title)}</strong><br/>
          <span>${escapeHtml(exp.area)} · ₹${exp.costInr} · ${exp.durationMin} min</span><br/>
          <span>Score ${exp.score.totalScore.toFixed(1)} · Crowd: ${escapeHtml(exp.crowdLevel)}</span>
        </div>`,
      );

      marker.on("click", () => {
        onSelectRef.current?.(exp.id);
      });

      marker.addTo(layerGroup);
      bounds.push([exp.publicLatitude, exp.publicLongitude]);

      if (isSelected) {
        marker.openPopup();
      }
    }

    if (selectedId !== null) {
      const selected = experiences.find((item) => item.id === selectedId);
      if (selected) {
        const targetLat = selected.sensitive
          ? selected.areaCentroidLatitude
          : (selected.publicLatitude ?? selected.areaCentroidLatitude);
        const targetLng = selected.sensitive
          ? selected.areaCentroidLongitude
          : (selected.publicLongitude ?? selected.areaCentroidLongitude);
        map.panTo([targetLat, targetLng], { animate: true });
        return;
      }
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    } else {
      map.setView([originLat, originLng], 12);
    }
  }, [experiences, originLat, originLng, selectedId]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated">
      <section
        ref={containerRef}
        className={`w-full ${heightClass}`}
        aria-label="Local Picks OpenStreetMap explorer"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface px-4 py-2 text-xs text-text-muted">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden="true" />
            Verified (Demo)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-danger" aria-hidden="true" />
            Outdated
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full border border-dashed border-text-primary bg-surface-muted"
              aria-hidden="true"
            />
            Sensitive (Area Circle)
          </span>
        </div>
        <span>Synthetic Pune-region locations</span>
      </div>
    </div>
  );
}
