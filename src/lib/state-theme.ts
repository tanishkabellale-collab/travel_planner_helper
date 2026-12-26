export type SupportedStateId =
  "maharashtra" | "assam" | "kerala" | "uttar-pradesh" | "rajasthan" | "himachal-pradesh";

export interface StateThemeConfig {
  id: SupportedStateId;
  name: string;
  eyebrow: string;
  accentHex: string;
  forestHex: string;
  isLiveTheme: boolean;
  statusLabel: "Default Hackathon State" | "Active State Identity" | "Theme Ready · Coming Soon";
  heritageSummary: string;
}

export const DEFAULT_SAFAR_STATE: SupportedStateId = "maharashtra";

export function resolveSupportedState(rawState?: string | null): SupportedStateId {
  const normalized = (rawState ?? "").trim().toLowerCase();
  if (normalized === "assam") {
    return "assam";
  }
  return DEFAULT_SAFAR_STATE;
}

export const STATE_THEMES: readonly StateThemeConfig[] = [
  {
    id: "maharashtra",
    name: "Maharashtra",
    eyebrow: "MAHARASHTRA · SAHYADRI · YOUR JOURNEY STARTS HERE",
    accentHex: "#E29A54",
    forestHex: "#18211D",
    isLiveTheme: true,
    statusLabel: "Default Hackathon State",
    heritageSummary: "Sahyadri hill forts, Konkan coast, and Pune-region local travel services.",
  },
  {
    id: "assam",
    name: "Assam",
    eyebrow: "ASSAM · BRAHMAPUTRA · MAJULI · TEA & WEAVING",
    accentHex: "#C63A2E",
    forestHex: "#0F3D3E",
    isLiveTheme: true,
    statusLabel: "Active State Identity",
    heritageSummary:
      "Brahmaputra river bends, Majuli island weaving, biodiversity, and tea valleys.",
  },
  {
    id: "kerala",
    name: "Kerala",
    eyebrow: "KERALA · BACKWATERS · COASTAL HERITAGE",
    accentHex: "#C49A3A",
    forestHex: "#143326",
    isLiveTheme: false,
    statusLabel: "Theme Ready · Coming Soon",
    heritageSummary: "Backwater canals, spice hills, and coastal towns.",
  },
  {
    id: "uttar-pradesh",
    name: "Uttar Pradesh",
    eyebrow: "UTTAR PRADESH · HERITAGE ARCHITECTURE",
    accentHex: "#8C2F39",
    forestHex: "#2B211E",
    isLiveTheme: false,
    statusLabel: "Theme Ready · Coming Soon",
    heritageSummary: "Historic riverfronts, stonework monuments, and sacred circuits.",
  },
  {
    id: "rajasthan",
    name: "Rajasthan",
    eyebrow: "RAJASTHAN · DESERT · ROYAL ARCHITECTURE",
    accentHex: "#C45D3A",
    forestHex: "#36201C",
    isLiveTheme: false,
    statusLabel: "Theme Ready · Coming Soon",
    heritageSummary: "Aravalli citadels, desert towns, and stepwell heritage.",
  },
  {
    id: "himachal-pradesh",
    name: "Himachal Pradesh",
    eyebrow: "HIMACHAL PRADESH · ALPINE VALLEYS · PINE FORESTS",
    accentHex: "#2D6A4F",
    forestHex: "#1B2622",
    isLiveTheme: false,
    statusLabel: "Theme Ready · Coming Soon",
    heritageSummary: "High mountain passes, cedar trails, and valley towns.",
  },
] as const;

export type DiscoverCategory =
  | "Forts"
  | "Nature"
  | "Food"
  | "Local Experiences"
  | "Heritage"
  | "Adventure"
  | "River & Islands"
  | "Weaving & Gamosa"
  | "Tea Landscapes"
  | "Biodiversity";

export type SafarTrustLevel =
  | "Official source"
  | "Verified information"
  | "Community reported"
  | "Estimated"
  | "Sample / demo data"
  | "Needs verification";

export interface StateDiscoverItem {
  id: string;
  title: string;
  region: string;
  category: DiscoverCategory;
  summary: string;
  trustLevel: SafarTrustLevel;
  linkedModuleLabel: string;
  href: string;
  isAvailableModule: boolean;
}

export const DISCOVER_MAHARASHTRA_ITEMS: readonly StateDiscoverItem[] = [
  {
    id: "raigad-ridge-overview",
    title: "Raigad Fort Heritage & Ropeway Context",
    region: "Raigad District · Sahyadri",
    category: "Forts",
    summary:
      "Capital hill fort of Chhatrapati Shivaji Maharaj's Hindavi Swarajya. Check route steps, seasonal wind cautions, and water carry reminders before climbing.",
    trustLevel: "Needs verification",
    linkedModuleLabel: "Forts Story",
    href: "#sahyadri-forts",
    isAvailableModule: true,
  },
  {
    id: "mulshi-sahyadri-trails",
    title: "Mulshi Foothills & Birding Spots",
    region: "Pune–Mulshi Corridor (Demo)",
    category: "Nature",
    summary:
      "Explore small-group morning nature walks and generalized sensitive eco-zones in our Pune-region LocalPicks demo dataset.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Open LocalPicks",
    href: "/features/localpicks?category=nature",
    isAvailableModule: true,
  },
  {
    id: "regional-maharashtrian-menus",
    title: "Marathi Menu & Allergen Decoder",
    region: "Pune & Konkan Demo Menus",
    category: "Food",
    summary:
      "Scan Marathi menus locally (Tesseract.js eng+hin+mar) or inspect Menu C with explicit peanut, mustard, vegan, and Jain ingredient evidence.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Open MenuLens",
    href: "/features/menulens",
    isAvailableModule: true,
  },
  {
    id: "clay-handloom-workshops",
    title: "Pottery & Handloom Community Sessions",
    region: "Baner & Pune Central (Demo)",
    category: "Local Experiences",
    summary:
      "Browse small-group craft workshops ranked transparently by crowd freshness, budget match, distance, and host verification recency.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Open LocalPicks",
    href: "/features/localpicks?category=craft",
    isAvailableModule: true,
  },
  {
    id: "old-quarter-story-walks",
    title: "Old Quarter & Stepwell Walks",
    region: "Pune & Wakad (Demo)",
    category: "Heritage",
    summary:
      "Discover neighborhood architecture walks and off-peak community spots alongside connectivity and public charging maps.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Open LocalPicks",
    href: "/features/localpicks?category=walk",
    isAvailableModule: true,
  },
  {
    id: "sahyadri-trek-prep",
    title: "Monsoon Ridge Prep & Offline Signal",
    region: "Sinhagad & Lonavala Corridor",
    category: "Adventure",
    summary:
      "Combine Pune-region Wi-Fi hotspot checks, offline SIM tips, and PowerMap charging stops before heading into ridge trails.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Open Connectivity",
    href: "/connectivity",
    isAvailableModule: true,
  },
] as const;

export const DISCOVER_ASSAM_ITEMS: readonly StateDiscoverItem[] = [
  {
    id: "majuli-river-island",
    title: "Majuli River Island Satras & Bamboo Craft",
    region: "Majuli · Midstream Brahmaputra",
    category: "River & Islands",
    summary:
      "Explore river-island monastic heritage, traditional mask-making workshops, and ferry crossing preparation shaped by seasonal river levels.",
    trustLevel: "Needs verification",
    linkedModuleLabel: "River Stories",
    href: "#assam-river-stories",
    isAvailableModule: true,
  },
  {
    id: "sualkuchi-gamosa-looms",
    title: "Sualkuchi Weaving & Phulam Gamosa Guilds",
    region: "Sualkuchi · Kamrup Riverbank",
    category: "Weaving & Gamosa",
    summary:
      "Understand authentic Assamese handloom traditions—Muga golden silk, Pat silk, and red-and-ivory Phulam Gamosa motifs—before visiting artisan looms.",
    trustLevel: "Needs verification",
    linkedModuleLabel: "Language Preview",
    href: "/features/preview/language-helper",
    isAvailableModule: false,
  },
  {
    id: "upper-assam-tea-estates",
    title: "Brahmaputra Valley Tea Gardens",
    region: "Jorhat & Dibrugarh Belt",
    category: "Tea Landscapes",
    summary:
      "Discover terraced Assam tea landscapes, heritage bamboo architecture, and seasonal harvest timing notes without inflated tourist promises.",
    trustLevel: "Needs verification",
    linkedModuleLabel: "Crowd Preview",
    href: "/features/preview/crowd-guide",
    isAvailableModule: false,
  },
  {
    id: "floodplain-biodiversity-trails",
    title: "Floodplain Wetlands & Sanctuary Buffers",
    region: "Kaziranga & Riverine Grasslands",
    category: "Biodiversity",
    summary:
      "Check protected-area seasonal closures, monsoon river alerts, and official park entry guidance—never inventing live safari slot availability.",
    trustLevel: "Needs verification",
    linkedModuleLabel: "Visa & Entry Preview",
    href: "/features/preview/visa-entry",
    isAvailableModule: false,
  },
  {
    id: "assamese-culinary-allergens",
    title: "Bamboo Shoot, Khorisa & Pitha Menu Safety",
    region: "MenuLens Regional Support (Demo)",
    category: "Food",
    summary:
      "Use MenuLens deterministic allergen & dietary evaluation alongside regional translation cues and staff-confirmation cards.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Open MenuLens",
    href: "/features/menulens",
    isAvailableModule: true,
  },
  {
    id: "river-ferry-connectivity-prep",
    title: "River Ferry Crossing Connectivity & Power",
    region: "Safar Go Core Utilities",
    category: "Heritage",
    summary:
      "Plan offline eSIM/connectivity fallbacks, battery charging checkpoints, and itemized medical discovery via Safar Go's live utility modules.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Open Connectivity",
    href: "/connectivity",
    isAvailableModule: true,
  },
] as const;

export interface SahyadriFortStory {
  id: string;
  name: string;
  district: string;
  role: string;
  verifiedOverview: string;
  visitorNote: string;
}

export const SAHYADRI_FORTS: readonly SahyadriFortStory[] = [
  {
    id: "raigad",
    name: "Raigad Fort",
    district: "Raigad District",
    role: "Capital of Hindavi Swarajya (1674 Coronation)",
    verifiedOverview:
      "Situated on an isolated Sahyadri massif, Raigad served as the royal capital where Chhatrapati Shivaji Maharaj was crowned in 1674.",
    visitorNote:
      "Verify current ropeway timings and seasonal weather advisories locally before ascent.",
  },
  {
    id: "rajgad",
    name: "Rajgad Fort",
    district: "Pune District",
    role: "First Political Capital & Three-Machi Citadel",
    verifiedOverview:
      "Known for its Padmavati, Suvela, and Sanjivani ridges, Rajgad served as the primary capital of the Maratha polity for over two decades prior to Raigad.",
    visitorNote: "Long exposed ridge routes require daylight planning, water, and footwear grip.",
  },
  {
    id: "shivneri",
    name: "Shivneri Fort",
    district: "Junnar, Pune District",
    role: "Birthplace of Chhatrapati Shivaji Maharaj",
    verifiedOverview:
      "A steep hill fort featuring seven sequential defensive gates and rock-cut water cisterns overlooking the Junnar valley.",
    visitorNote: "Expect stone steps; accessibility and heat precautions vary by season.",
  },
  {
    id: "sinhagad",
    name: "Sinhagad Fort",
    district: "Near Pune",
    role: "Historic Hilltop Bastion Overlooking Mutha Valley",
    verifiedOverview:
      "Formerly known as Kondhana, Sinhagad guards the Sahyadri approaches south of Pune and preserves memorials to Tanaji Malusare.",
    visitorNote:
      "High weekend visitor volume; crowd and road access timings should be verified locally.",
  },
] as const;

export interface AssamRiverStory {
  id: string;
  name: string;
  region: string;
  tradition: string;
  verifiedOverview: string;
  visitorNote: string;
}

export const ASSAM_RIVER_STORIES: readonly AssamRiverStory[] = [
  {
    id: "majuli",
    name: "Majuli River Island",
    region: "Brahmaputra Midstream",
    tradition: "Neo-Vaishnavite Satras, Bamboo Stilt Architecture & Mask Craft",
    verifiedOverview:
      "One of the world's largest inhabited river islands, where Neo-Vaishnavite Satras preserve Bhaona performance traditions, Samaguri mask making, and riverine village life.",
    visitorNote:
      "Ferry departures from Nimati Ghat shift with Brahmaputra water levels—verify locally.",
  },
  {
    id: "sualkuchi",
    name: "Sualkuchi Weaving Heritage",
    region: "Kamrup · North Bank",
    tradition: "Muga Golden Silk, Eri & Phulam Gamosa Handlooms",
    verifiedOverview:
      "Renowned across Assam for family-run pit looms weaving authentic Muga silk and ceremonial vermilion-and-ivory Phulam Gamosa textiles.",
    visitorNote: "Verify GI-tagged handloom marks directly with recognized artisan cooperatives.",
  },
  {
    id: "brahmaputra-tea",
    name: "Upper Assam Tea Landscapes",
    region: "Jorhat & Dibrugarh Valley",
    tradition: "Lowland River-Valley Tea Estates & Heritage Architecture",
    verifiedOverview:
      "Fed by Brahmaputra monsoon humidity, Assam's valley tea gardens pair distinctive second-flush harvests with quiet shaded estate lanes.",
    visitorNote:
      "Public road corridors differ from private estates—confirm visitor access beforehand.",
  },
  {
    id: "kaziranga-wetlands",
    name: "Brahmaputra Floodplain Biodiversity",
    region: "Central Assam Grasslands",
    tradition: "Tall Elephant Grasslands, Beels & Migratory Waterbirds",
    verifiedOverview:
      "Annual river floods renew alluvial grasslands and wetlands that sustain iconic riverine wildlife and seasonal community fisheries.",
    visitorNote:
      "Park zones close seasonally during monsoon; check official Assam Forest advisories.",
  },
] as const;
