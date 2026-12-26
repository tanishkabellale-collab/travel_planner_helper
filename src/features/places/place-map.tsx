"use client";

import { useEffect, useRef, useState } from "react";
import { Layers, LocateFixed, Minus, Plus, MapPin } from "lucide-react";
import { LAUNCH_CITY } from "@/lib/constants";
import type { PlaceSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

interface PlaceMapProps {
  places: PlaceSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function PlaceMap({ places, selectedId, onSelect }: PlaceMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("maplibre-gl").Map | null>(null);
  const markersRef = useRef<import("maplibre-gl").Marker[]>([]);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [heritageTint, setHeritageTint] = useState(false);
  const [locateMessage, setLocateMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;

    async function initMap() {
      try {
        const maplibregl = await import("maplibre-gl");
        if (cancelled || !containerRef.current) return;

        maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

        const map = new maplibregl.Map({
          container: containerRef.current,
          style: OPENFREEMAP_STYLE,
          center: [LAUNCH_CITY.center.lng, LAUNCH_CITY.center.lat],
          zoom: LAUNCH_CITY.defaultZoom,
          attributionControl: false,
        });

        // Visible OpenFreeMap / OpenMapTiles / OpenStreetMap credit required by terms.
        map.addControl(
          new maplibregl.AttributionControl({
            compact: false,
          }),
          "bottom-right"
        );

        map.on("load", () => {
          if (!cancelled) setMapReady(true);
        });

        map.on("error", () => {
          if (!cancelled) {
            setMapError(
              "Map tiles could not load right now. Use the place list and coordinate links below — everything else still works."
            );
          }
        });

        mapRef.current = map;
      } catch {
        if (!cancelled) {
          setMapError(
            "Interactive map is unavailable on this browser. The accessible place list remains fully usable."
          );
        }
      }
    }

    initMap();

    return () => {
      cancelled = true;
      for (const m of markersRef.current) m.remove();
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync markers directly with the exact same places array as the list.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    let cancelled = false;
    async function syncMarkers() {
      const maplibregl = await import("maplibre-gl");
      if (cancelled || !mapRef.current) return;

      for (const m of markersRef.current) m.remove();
      markersRef.current = [];

      for (const place of places) {
        const isSelected = place.id === selectedId;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("aria-label", `${place.name} (${place.overall_status})`);
        btn.className = cn(
          "flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-md transition-transform cursor-pointer",
          isSelected
            ? "bg-[#6B1420] border-[#E2B04A] text-[#FFF8EA] scale-115 z-10"
            : place.overall_status === "verified"
              ? "bg-[#1F4D3A] border-[#FFF8EA] text-[#FFF8EA]"
              : place.overall_status === "needs_verification"
                ? "bg-[#F6D38B] border-[#6B1420] text-[#2B1A14]"
                : "bg-[#EFE9DF] border-[#624B41] text-[#2B1A14]"
        );
        btn.innerHTML =
          '<span style="font-size:12px;font-weight:700;line-height:1;">●</span>';
        btn.addEventListener("click", () => {
          onSelect(place.id);
        });

        const marker = new maplibregl.Marker({ element: btn })
          .setLngLat([place.lng, place.lat])
          .addTo(mapRef.current);
        markersRef.current.push(marker);
      }
    }

    syncMarkers();
    return () => {
      cancelled = true;
    };
  }, [places, selectedId, onSelect, mapReady]);

  // Center gently on selected place
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const place = places.find((p) => p.id === selectedId);
    if (!place) return;
    map.easeTo({ center: [place.lng, place.lat], duration: 350 });
  }, [selectedId, places]);

  function handleZoom(delta: number) {
    const map = mapRef.current;
    if (!map) return;
    map.zoomTo(map.getZoom() + delta, { duration: 200 });
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      setLocateMessage("Location is not supported in this browser.");
      return;
    }
    setLocateMessage("Locating…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocateMessage(null);
        mapRef.current?.easeTo({
          center: [pos.coords.longitude, pos.coords.latitude],
          zoom: 14,
          duration: 400,
        });
      },
      () => {
        setLocateMessage("Location permission denied. Showing Pune center.");
        mapRef.current?.easeTo({
          center: [LAUNCH_CITY.center.lng, LAUNCH_CITY.center.lat],
          zoom: LAUNCH_CITY.defaultZoom,
        });
      },
      { timeout: 8000 }
    );
  }

  return (
    <div className="gold-ornament-border overflow-hidden rounded-[16px] bg-[var(--card)]">
      <div className="relative h-[300px] w-full bg-[#EFE4CA]">
        <div
          ref={containerRef}
          className={cn(
            "h-full w-full",
            heritageTint && "sepia-[0.22] contrast-[0.98]"
          )}
          aria-label="Interactive map of Pune places"
        />

        {/* Map Controls: Zoom, Locate, Layer */}
        <div className="absolute left-3 top-3 z-10 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleZoom(1)}
            aria-label="Zoom in"
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--card)] text-[var(--ink)] shadow-sm hover:bg-[#F3E5C5] cursor-pointer"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-1)}
            aria-label="Zoom out"
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--card)] text-[var(--ink)] shadow-sm hover:bg-[#F3E5C5] cursor-pointer"
          >
            <Minus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleLocate}
            aria-label="Locate me"
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--card)] text-[var(--ink)] shadow-sm hover:bg-[#F3E5C5] cursor-pointer"
          >
            <LocateFixed className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setHeritageTint((prev) => !prev)}
            aria-pressed={heritageTint}
            aria-label="Toggle warm map layer"
            title="Toggle warm map tint"
            className={cn(
              "inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border shadow-sm cursor-pointer",
              heritageTint
                ? "border-[var(--maroon)] bg-[var(--maroon)] text-[#FFF8EA]"
                : "border-[var(--border)] bg-[var(--card)] text-[var(--ink)] hover:bg-[#F3E5C5]"
            )}
          >
            <Layers className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Loading or error fallback overlay (never hides list!) */}
        {mapError ? (
          <div
            role="status"
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[var(--card)]/95 p-5 text-center"
          >
            <MapPin className="h-7 w-7 text-[var(--maroon)]" aria-hidden="true" />
            <p className="mt-2 font-heading text-[20px] font-bold text-[var(--maroon)]">
              List view ready
            </p>
            <p className="mt-1 max-w-[320px] text-[14px] text-[var(--ink-muted)]">
              {mapError}
            </p>
            <div className="mt-3 text-[12px] text-[var(--ink-muted)]">
              Provider: OpenFreeMap © OpenMapTiles · © OpenStreetMap
            </div>
          </div>
        ) : null}

        {locateMessage ? (
          <div
            role="status"
            className="absolute bottom-8 left-3 right-3 z-20 rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-[13px] text-[var(--ink)] shadow"
          >
            {locateMessage}
          </div>
        ) : null}
      </div>

      {/* Keyboard / screen-reader list alternative to map pins + explicit attribution */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--card)] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink-muted)]">
          <span>
            Map data:{" "}
            <a
              href="https://openfreemap.org"
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-[var(--maroon)]"
            >
              OpenFreeMap
            </a>{" "}
            © OpenMapTiles · © OpenStreetMap
          </span>
          <span>{places.length} pinned</span>
        </div>
        {places.length > 0 ? (
          <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar pb-1" aria-label="Map pins list alternative">
            {places.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelect(p.id)}
                className={cn(
                  "shrink-0 rounded-full border px-2.5 py-1 text-[12px] font-medium whitespace-nowrap cursor-pointer min-h-[36px]",
                  p.id === selectedId
                    ? "border-[var(--maroon)] bg-[var(--maroon)] text-[#FFF8EA]"
                    : "border-[var(--border)] bg-[var(--cream)] text-[var(--ink)] hover:bg-[#EFE0BF]"
                )}
              >
                {p.name.replace(" (Demo)", "")}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function MapLegend() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[12px]">
      <StatusBadge status="verified" />
      <StatusBadge status="needs_verification" />
      <StatusBadge status="unknown" />
    </div>
  );
}
