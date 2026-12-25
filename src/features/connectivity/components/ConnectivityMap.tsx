"use client";

import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import type { ConnectivityLocation } from "@/features/connectivity/types";

const DynamicLeafletMap = dynamic(() => import("@/features/connectivity/components/LeafletMap"), {
  ssr: false,
  loading: () => <LoadingState label="Loading OpenStreetMap view" rows={5} />,
});

interface ConnectivityMapProps {
  locations: readonly ConnectivityLocation[];
  selectedId: string | null;
  onSelect?: (id: string) => void;
  heightClass?: string;
}

export function ConnectivityMap({
  locations,
  selectedId,
  onSelect,
  heightClass,
}: ConnectivityMapProps) {
  return (
    <ErrorBoundary title="Map preview unavailable">
      <DynamicLeafletMap
        locations={locations}
        selectedId={selectedId}
        onSelect={onSelect}
        heightClass={heightClass}
      />
    </ErrorBoundary>
  );
}
