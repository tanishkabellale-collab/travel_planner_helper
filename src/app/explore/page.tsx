import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { ExploreClient } from "@/features/places/explore-client";
import { PlaceCardSkeleton } from "@/components/state-panels";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const repo = getRepository();
  const user = await getSessionUser();

  const [placesResult, savedIds] = await Promise.all([
    repo.listPlaces({ page: 1, limit: 25, sort: "recommended" }),
    user ? repo.listSavedPlaceIds(user.id) : Promise.resolve([]),
  ]);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] space-y-4 p-6">
          <PlaceCardSkeleton />
          <PlaceCardSkeleton />
        </div>
      }
    >
      <ExploreClient
        initialPlaces={placesResult.items}
        initialSavedIds={savedIds}
        mode={placesResult.mode}
      />
    </Suspense>
  );
}
