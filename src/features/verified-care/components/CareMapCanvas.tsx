"use client";

import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import type { RankedCareProvider } from "@/features/verified-care/types";

const DynamicCareLeafletMap = dynamic(
  () => import("@/features/verified-care/components/CareLeafletMap"),
  {
    ssr: false,
    loading: () => <LoadingState label="Loading Verified Care clinic map" rows={5} />,
  },
);

interface CareMapCanvasProps {
  providers: readonly RankedCareProvider[];
  originLat: number;
  originLng: number;
  selectedId: number | null;
  onSelect?: (id: number) => void;
  heightClass?: string;
}

export function CareMapCanvas({
  providers,
  originLat,
  originLng,
  selectedId,
  onSelect,
  heightClass,
}: CareMapCanvasProps) {
  return (
    <ErrorBoundary title="Care clinic map unavailable">
      <DynamicCareLeafletMap
        providers={providers}
        originLat={originLat}
        originLng={originLng}
        selectedId={selectedId}
        onSelect={onSelect}
        heightClass={heightClass}
      />
    </ErrorBoundary>
  );
}
