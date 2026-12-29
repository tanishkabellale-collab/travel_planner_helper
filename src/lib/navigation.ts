import { FEATURE_MODULES, getFeatureBySlug } from "@/features/registry";
import type { FeatureSlug, FeatureStatus } from "@/types";

export interface NavItem {
  id: "home" | FeatureSlug;
  label: string;
  shortLabel: string;
  description: string;
  /**
   * Active route path when implemented; null while planned to prevent broken links.
   */
  href: string | null;
  plannedHref: string;
  status: "active" | FeatureStatus;
  featureNumber?:
    | 1
    | 2
    | 3
    | 4
    | 5
    | 6
    | 7
    | 8
    | 9
    | 10
    | 11
    | 12
    | 13
    | 14
    | 15
    | 16
    | 17
    | 18
    | 19;
}

const CORE_NAV_ITEMS: readonly NavItem[] = [
  {
    id: "home",
    label: "Overview",
    shortLabel: "Overview",
    description: "Platform foundation status and module directory.",
    href: "/",
    plannedHref: "/",
    status: "active",
  },
];

const FEATURE_NAV_ITEMS: readonly NavItem[] = FEATURE_MODULES.map((feature) => ({
  id: feature.slug,
  label: feature.name,
  shortLabel: feature.shortLabel,
  description: feature.description,
  href: feature.status === "active" ? feature.plannedRoute : null,
  plannedHref: feature.plannedRoute,
  status: feature.status,
  featureNumber: feature.number,
}));

export const NAV_ITEMS: readonly NavItem[] = [...CORE_NAV_ITEMS, ...FEATURE_NAV_ITEMS];

export function getActiveNavItems(): readonly NavItem[] {
  return NAV_ITEMS.filter((item): item is NavItem & { href: string } => item.href !== null);
}

export function getFeatureNavItems(): readonly NavItem[] {
  return FEATURE_NAV_ITEMS;
}

export type NavCategoryId =
  "plan" | "move" | "eat-explore" | "safety-health" | "stay-connect" | "money-help";

export type CatalogPreviewSlug =
  | "trip-planner"
  | "crowd-guide"
  | "fair-price"
  | "language-helper"
  | "local-transport"
  | "verified-reviews"
  | "solo-companions"
  | "accessibility"
  | "true-cost"
  | "help-now";

export interface CatalogFeatureItem {
  number: number;
  id: string;
  title: string;
  description: string;
  categories: readonly NavCategoryId[];
  href: string;
  isAvailable: boolean;
  linkedModuleSlug?: FeatureSlug;
  previewSlug?: CatalogPreviewSlug;
  expectedProvenance: string;
}

export interface NavCategoryGroup {
  id: NavCategoryId;
  label: string;
  emoji: string;
  shortDescription: string;
}

export const NAV_CATEGORIES: readonly NavCategoryGroup[] = [
  {
    id: "plan",
    label: "Plan",
    emoji: "🧭",
    shortDescription: "Experiences, itinerary, crowd & visa requirements",
  },
  {
    id: "move",
    label: "Move",
    emoji: "🚕",
    shortDescription: "Transport, fair pricing, language & flight assist",
  },
  {
    id: "eat-explore",
    label: "Eat & Explore",
    emoji: "🍛",
    shortDescription: "Menu Lens, local experiences & verified trust reviews",
  },
  {
    id: "safety-health",
    label: "Safety & Health",
    emoji: "🛡",
    shortDescription: "Women-first safety, doctors, insurance & solo trips",
  },
  {
    id: "stay-connect",
    label: "Stay & Connect",
    emoji: "🏨",
    shortDescription: "Wi-Fi connectivity, charging spots & accessibility",
  },
  {
    id: "money-help",
    label: "Money & Help",
    emoji: "💰",
    shortDescription: "True costs, currency helper & instant Help Now",
  },
] as const;

function buildCatalogFeatureFromModule(
  slug: FeatureSlug,
  config: Omit<CatalogFeatureItem, "href" | "isAvailable" | "linkedModuleSlug">,
): CatalogFeatureItem {
  const registered = getFeatureBySlug(slug);
  const isAvailable = registered?.status === "active";
  return {
    ...config,
    href: registered?.plannedRoute ?? `/features/${slug}`,
    isAvailable,
    linkedModuleSlug: slug,
  };
}

function buildPlannedCatalogItem(
  previewSlug: CatalogPreviewSlug,
  config: Omit<CatalogFeatureItem, "href" | "isAvailable" | "previewSlug">,
): CatalogFeatureItem {
  return {
    ...config,
    href: `/features/preview/${previewSlug}`,
    isAvailable: false,
    previewSlug,
  };
}

/**
 * Single authoritative 20-feature catalog shared by desktop mega-menus,
 * mobile expandable categories, homepage category cards, and preview pages.
 */
export const CATALOG_FEATURES: readonly CatalogFeatureItem[] = [
  buildCatalogFeatureFromModule("connectivity", {
    number: 1,
    id: "connectivity",
    title: "Connectivity Finder",
    description:
      "Find tested demo Wi-Fi hotspots, eSIM info, Local SIM options, and offline signal tips.",
    categories: ["stay-connect"],
    expectedProvenance: "Sample / demo data",
  }),
  buildCatalogFeatureFromModule("women-safety", {
    number: 2,
    id: "women-safety",
    title: "Women-First Safety",
    description:
      "Verified 112/181/Pune emergency helplines, One Stop Centre checks, one-time location share & local contacts.",
    categories: ["safety-health"],
    expectedProvenance: "Official ERSS & District Directory / Needs verification",
  }),
  buildCatalogFeatureFromModule("powermap", {
    number: 3,
    id: "powermap",
    title: "Power Map",
    description:
      "Locate public charging points, filter USB-C/AC ports, check status, and inspect plug guides.",
    categories: ["stay-connect"],
    expectedProvenance: "Sample / demo data + Community reported",
  }),
  buildCatalogFeatureFromModule("verified-care", {
    number: 4,
    id: "verified-care",
    title: "Verified Care Finder",
    description:
      "Search doctors and clinics by specialty, itemized INR fee transparency, and credential state.",
    categories: ["safety-health"],
    expectedProvenance: "Sample / demo data",
  }),
  buildCatalogFeatureFromModule("menulens", {
    number: 5,
    id: "menulens",
    title: "Menu Lens",
    description:
      "Inspect demo menus or run consent-gated OCR for deterministic dietary & allergen evidence.",
    categories: ["eat-explore"],
    expectedProvenance: "Sample / demo data + Needs verification",
  }),
  buildCatalogFeatureFromModule("localpicks", {
    number: 6,
    id: "localpicks",
    title: "Local Experiences",
    description:
      "Discover small-group local picks, crowd freshness, and generalized private zone protection.",
    categories: ["plan", "eat-explore"],
    expectedProvenance: "Sample / demo data + Community reported",
  }),
  buildCatalogFeatureFromModule("true-cost", {
    number: 7,
    id: "true-cost",
    title: "True Cost Calculator",
    description: "Itemized trip, transport, stay, tax, hidden-fee, and contingency cost estimator.",
    categories: ["money-help"],
    expectedProvenance: "Estimated",
  }),
  buildCatalogFeatureFromModule("fair-price", {
    number: 8,
    id: "fair-price",
    title: "Fair Price & Scam Guide",
    description:
      "Fair-price quote checker, demo transport fare estimator, and tourist scam advisories.",
    categories: ["move"],
    expectedProvenance: "Official source / Estimated",
  }),
  {
    number: 9,
    id: "language-helper",
    title: "Language & Phrase Helper",
    description:
      "Essential travel, dietary, medical, and emergency phrases with pronunciation, Show-Local cards, and native-review indicators.",
    categories: ["move"],
    href: "/features/language-helper",
    isAvailable: true,
    expectedProvenance: "Needs verification",
    linkedModuleSlug: "language-helper",
  },
  buildCatalogFeatureFromModule("trip-planner", {
    number: 10,
    id: "trip-planner",
    title: "Trip Planner / Itinerary",
    description:
      "Day-plan itinerary workspace with overlap detection, reordering, and estimated cost totals.",
    categories: ["plan"],
    expectedProvenance: "Estimated",
  }),
  buildCatalogFeatureFromModule("verified-reviews", {
    number: 11,
    id: "verified-reviews",
    title: "Verified Reviews & Trust Score",
    description:
      "Heuristic review trust signals flagging burst activity, duplicate text, and rating anomalies for human review.",
    categories: ["eat-explore"],
    expectedProvenance: "Verified information / Community reported",
  }),
  buildCatalogFeatureFromModule("currency-helper", {
    number: 12,
    id: "currency-helper",
    title: "Currency & Payment Helper",
    description:
      "Manual FX fee estimator, official HDFC/ICICI forex markups, DCC warning, RBI LRS limits, and UPI status.",
    categories: ["money-help"],
    expectedProvenance: "Official RBI & Bank Schedules / Needs verification",
  }),
  buildCatalogFeatureFromModule("crowd-guide", {
    number: 13,
    id: "crowd-guide",
    title: "Crowd & Overtourism Guide",
    description:
      "Freshness-gated crowd levels and sample-count thresholds separating live data from historical patterns.",
    categories: ["plan"],
    expectedProvenance: "Community reported / Estimated",
  }),
  buildCatalogFeatureFromModule("visa-checker", {
    number: 14,
    id: "visa-checker",
    title: "Visa & Entry Requirements",
    description:
      "Official MEA outbound visa notes, MHA India e-Visa fees, and selected ILP state links.",
    categories: ["plan"],
    expectedProvenance: "Official MEA, MHA & ILP / Needs verification",
  }),
  buildCatalogFeatureFromModule("flight-assist", {
    number: 15,
    id: "flight-assist",
    title: "Flight & Baggage Assist",
    description:
      "DGCA disruption rights, evidence checklists, refund conditions, and AirSewa grievance steps.",
    categories: ["move"],
    expectedProvenance: "Official DGCA CAR / AirSewa / Needs verification",
  }),
  buildCatalogFeatureFromModule("accessibility", {
    number: 16,
    id: "accessibility",
    title: "Accessibility Finder",
    description:
      "17 mobility, vision, hearing, and sensory accessibility criteria with explicit verification status badges.",
    categories: ["safety-health", "stay-connect"],
    expectedProvenance: "Needs verification",
  }),
  buildCatalogFeatureFromModule("travel-insurance", {
    number: 17,
    id: "travel-insurance",
    title: "Travel Insurance",
    description:
      "Factual comparison of official Indian policy wordings (UINs), exclusions, claim checklists, and IRDAI Bima Bharosa links.",
    categories: ["safety-health"],
    expectedProvenance: "Official Policy Wordings & IRDAI / Needs verification",
  }),
  buildCatalogFeatureFromModule("solo-companions", {
    number: 18,
    id: "solo-companions",
    title: "Solo Traveler Companions",
    description:
      "Age-aware safety gate for opt-in adult companion discovery with strict minor protection.",
    categories: ["safety-health"],
    expectedProvenance: "Needs verification",
  }),
  buildCatalogFeatureFromModule("local-transport", {
    number: 19,
    id: "local-transport",
    title: "Local Transport & Navigation",
    description:
      "Accessible local transit route planner across 8 modes with live vs. schedule/demo provenance.",
    categories: ["move"],
    expectedProvenance: "Official source / Community reported",
  }),
  buildPlannedCatalogItem("help-now", {
    number: 20,
    id: "help-now",
    title: "Help Now / Emergency Support",
    description:
      "Problem-first guidance routing emergencies, medical care, navigation, or disputes immediately.",
    categories: ["money-help"],
    expectedProvenance: "Official source / Prototype guidance",
  }),
] as const;

export function getCatalogFeaturesByCategory(categoryId: NavCategoryId): CatalogFeatureItem[] {
  return CATALOG_FEATURES.filter((item) => item.categories.includes(categoryId));
}

export function getPreviewFeatureBySlug(slug: string): CatalogFeatureItem | undefined {
  return CATALOG_FEATURES.find((item) => item.previewSlug === slug);
}
