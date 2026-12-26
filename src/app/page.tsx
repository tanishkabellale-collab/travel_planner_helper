import { getRepository } from "@/lib/db/repository";
import { HomeJourneyClient } from "@/features/home/home-journey-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const repo = getRepository();
  const res = await repo.listPlaces({ page: 1, limit: 50, sort: "name" });

  // Prioritize a REAL OpenStreetMap Pune record with at least one non-unknown fact.
  const osmPlaces = res.items.filter((p) => !p.is_demo);
  const featuredPlace =
    osmPlaces.find((p) => p.name.includes("Tarkeshwar")) ??
    osmPlaces.find((p) => p.facts.some((f) => f.status !== "unknown")) ??
    osmPlaces[0] ??
    res.items[0] ??
    null;

  // Prefer real OSM records that show known tags cleanly
  const punePlaces = (osmPlaces.length > 0 ? osmPlaces : res.items)
    .sort((a, b) => {
      const aKnown = a.facts.filter((f) => f.status !== "unknown").length;
      const bKnown = b.facts.filter((f) => f.status !== "unknown").length;
      return bKnown - aKnown;
    })
    .slice(0, 3);

  return (
    <HomeJourneyClient
      featuredPlace={featuredPlace}
      punePlaces={punePlaces}
    />
  );
}
