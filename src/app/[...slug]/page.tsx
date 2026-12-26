import { notFound } from "next/navigation";
import { ComingSoonPage } from "@/components/coming-soon-page";

interface RouteMeta {
  title: string;
  section: string;
  phase: string;
  description: string;
}

const PLANNED_ROUTES: Record<string, RouteMeta> = {
  accessibility: {
    title: "Accessibility Explorer",
    section: "Explore",
    phase: "Phase 2",
    description:
      "Dedicated view for step-free entry, ramps, lifts, door widths, accessible toilets, and parking — showing only checked facts.",
  },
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
  trips: {
    title: "My Trips",
    section: "My Trips",
    phase: "Phase 4",
    description:
      "Simple day-by-day trip planner built around verified places and offline notes.",
  },
  "trips/calendar": {
    title: "Trip Calendar",
    section: "My Trips",
    phase: "Phase 4",
    description:
      "View travel dates, check-ins, and reminders in one calm timeline.",
  },
  "trips/documents": {
    title: "Travel Documents",
    section: "My Trips",
    phase: "Phase 4",
    description:
      "Private checklist for IDs, visas, permits, and bookings (stored securely with consent).",
  },
  "trips/insurance": {
    title: "Travel Insurance",
    section: "My Trips",
    phase: "Phase 4",
    description:
      "Plain-English checklist of what to verify before travelling in India, including cashless hospital rules.",
  },
  transport: {
    title: "Local Transport",
    section: "Transport",
    phase: "Phase 4",
    description:
      "Metro, bus, auto, and taxi norms for Pune with fair-fare tips and verified station access facts.",
  },
  "transport/flights": {
    title: "Flights & Baggage",
    section: "Transport",
    phase: "Phase 4",
    description:
      "Baggage checklists, terminal transfer guides, and verified airport desk info.",
  },
  "food/menu": {
    title: "Menu Guide & Translator",
    section: "Food & Language",
    phase: "Phase 4",
    description:
      "Plain-English dish explanations, allergen notes, and future Bhashini translation support.",
  },
  language: {
    title: "Local Phrases",
    section: "Food & Language",
    phase: "Phase 4",
    description:
      "Offline-ready Marathi, Hindi, and regional phrase cards for everyday travel and safety.",
  },
  "money/trip-cost": {
    title: "Trip Cost Estimator",
    section: "Money",
    phase: "Phase 4",
    description:
      "Transparent daily budget estimates based on dated local observations.",
  },
  "money/fair-prices": {
    title: "Fair Prices Guide",
    section: "Money",
    phase: "Phase 4",
    description:
      "Typical local prices for transport, water, meals, and clinic visits with check dates.",
  },
  "money/fees": {
    title: "Fees & Forex",
    section: "Money",
    phase: "Phase 4",
    description:
      "ATM, UPI, card acceptance, and foreign exchange fee notes with no hidden sponsors.",
  },
  safety: {
    title: "Women & Solo Safety",
    section: "Safety & Health",
    phase: "Phase 3",
    description:
      "Verified late-evening transport info, lighting checks, safe hubs, and trusted contact tools.",
  },
  doctors: {
    title: "Doctors & Clinics",
    section: "Safety & Health",
    phase: "Phase 3",
    description:
      "Dedicated doctor directory with speciality, spoken languages, fee ranges, cashless status, and open-data imports (data.gov.in).",
  },
  wifi: {
    title: "WiFi Spots",
    section: "WiFi & Charging",
    phase: "Phase 3",
    description:
      "Cafes, libraries, and transit spaces with checked download speeds, sign-in method, and free/paid status.",
  },
  charging: {
    title: "Charging Points",
    section: "WiFi & Charging",
    phase: "Phase 3",
    description:
      "Working plug counts and socket types checked by travellers and verified by admins.",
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
  helplines: {
    title: "All Helplines",
    section: "Help",
    phase: "Phase 3",
    description:
      "State-by-state verified helplines alongside 112, 181, 1363, and 139. For immediate help, visit /emergency.",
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
