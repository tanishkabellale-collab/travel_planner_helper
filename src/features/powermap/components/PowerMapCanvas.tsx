"use client";

import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import type { PowerMapLocation } from "@/features/powermap/types";

const DynamicPowerMapLeaflet = dynamic(
  () => import("@/features/powermap/components/PowerMapLeaflet"),
  {
    ssr: false,
    loading: () => <LoadingState label="Loading PowerMap OpenStreetMap view" rows={5} />,
  },
);

interface PowerMapCanvasProps {
  locations: readonly PowerMapLocation[];
  selectedId: string | null;
  onSelect?: (id: string) => void;
  heightClass?: string;
}

export function PowerMapCanvas({
  locations,
  selectedId,
  onSelect,
  heightClass,
}: PowerMapCanvasProps) {
  return (
    <ErrorBoundary title="PowerMap view unavailable">
      <DynamicPowerMapLeaflet
        locations={locations}
        selectedId={selectedId}
        onSelect={onSelect}
        heightClass={heightClass}
      />
    </ErrorBoundary>
  );
}
