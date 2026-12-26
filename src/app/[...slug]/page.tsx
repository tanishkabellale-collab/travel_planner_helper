import { notFound } from "next/navigation";
import { ComingSoonPage } from "@/components/coming-soon-page";

interface RouteMeta {
  title: string;
  section: string;
  phase: string;
  description: string;
}

const PLANNED_ROUTES: Record<string, RouteMeta> = {
  "explore/local-picks": {
    title: "Local Picks",
    section: "Explore",
    phase: "Phase 2",
    description:
      "Curated neighbourhood spots checked by local contributors with transparent sources and visit dates.",
  },
  "explore/crowds": {
    title: "Crowd Levels",
    section: "Explore",
    phase: "Phase 2",
    description:
      "Best times to visit popular places with clear confidence notes and report dates.",
  },
  reviews: {
    title: "Community Reviews",
    section: "Community",
    phase: "Phase 5",
    description:
      "Moderated, fact-focused notes from travellers — kept separate from official verified facts.",
  },
  companions: {
    title: "Travel Companions",
    section: "Community",
    phase: "Phase 5",
    description:
      "Planned post-legal-review feature for safe, verified group travel connections.",
  },
  feedback: {
    title: "Feedback",
    section: "Community",
    phase: "Phase 5",
    description:
      "Share ideas or issues with the four-student team building Travelerly.",
  },
  assistant: {
    title: "Travelerly Assistant",
    section: "Help",
    phase: "Phase 5",
    description:
      "Citation-only assistant that answers strictly from verified Travelerly facts — never guesses.",
  },
};

export default async function PlannedRoutePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const key = slug.join("/");
  const meta = PLANNED_ROUTES[key];

  if (!meta) {
    notFound();
  }

  return (
    <ComingSoonPage
      title={meta.title}
      section={meta.section}
      phase={meta.phase}
      description={meta.description}
    />
  );
}
