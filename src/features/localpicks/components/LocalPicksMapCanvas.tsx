"use client";

import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import type { LocalPickPublicExperience } from "@/features/localpicks/types";

const DynamicLocalPicksLeafletMap = dynamic(
  () => import("@/features/localpicks/components/LocalPicksLeafletMap"),
  {
    ssr: false,
    loading: () => <LoadingState label="Loading Local Picks OpenStreetMap" rows={5} />,
  },
);

interface LocalPicksMapCanvasProps {
  experiences: readonly LocalPickPublicExperience[];
  originLat: number;
  originLng: number;
  selectedId: number | null;
  onSelect?: (id: number) => void;
  heightClass?: string;
}

export function LocalPicksMapCanvas({
  experiences,
  originLat,
  originLng,
  selectedId,
  onSelect,
  heightClass,
}: LocalPicksMapCanvasProps) {
  return (
    <ErrorBoundary title="Local Picks map unavailable">
      <DynamicLocalPicksLeafletMap
        experiences={experiences}
        originLat={originLat}
        originLng={originLng}
        selectedId={selectedId}
        onSelect={onSelect}
        heightClass={heightClass}
      />
    </ErrorBoundary>
  );
}
