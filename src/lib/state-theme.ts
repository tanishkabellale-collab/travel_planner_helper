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

export const SAFAR_STATE_COOKIE_NAME = "safar_go_state";
export const SAFAR_STATE_STORAGE_KEY = "safar_go_selected_state";
export const SAFAR_STATE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export const SUPPORTED_STATE_IDS: readonly SupportedStateId[] = [
  "maharashtra",
  "assam",
  "kerala",
  "uttar-pradesh",
  "rajasthan",
  "himachal-pradesh",
] as const;

const SUPPORTED_STATE_SET = new Set<string>(SUPPORTED_STATE_IDS);

/**
 * Strictly validates a raw state value against all six supported states.
 * Returns null when missing, empty, outdated, or invalid (never silently defaults to Maharashtra).
 */
export function parseSupportedState(rawState?: string | null): SupportedStateId | null {
  const normalized = (rawState ?? "").trim().toLowerCase();
  if (!normalized || !SUPPORTED_STATE_SET.has(normalized)) {
    return null;
  }
  return normalized as SupportedStateId;
}

/**
 * Resolves the active state from URL query param first, then persisted cookie/storage.
 * Returns null when neither contains a valid supported state.
 */
export function pickEffectiveState(
  queryState?: string | null,
  persistedState?: string | null,
): SupportedStateId | null {
  return parseSupportedState(queryState) ?? parseSupportedState(persistedState);
}

/**
 * Resolves the currently active detailed UI theme (Maharashtra or Assam).
 * Preserves existing landing behavior until detailed UIs for the other four states ship.
 */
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
    eyebrow: "MAHARASHTRA · FORTS · SAHYADRI HERITAGE",
    accentHex: "#C65D21",
    forestHex: "#173F35",
    isLiveTheme: true,
    statusLabel: "Default Hackathon State",
    heritageSummary:
      "Maratha hill forts, Sahyadri landscapes, Konkan coast, caves, and Warli traditions.",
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
  | "Sahyadri & Hill Stations"
  | "Konkan Coast"
  | "Ancient Heritage"
  | "Spiritual Tourism"
  | "Cities & Culture"
  | "Art & Traditions"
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
  imageSrc?: string;
  imageAlt?: string;
}

export const DISCOVER_MAHARASHTRA_ITEMS: readonly StateDiscoverItem[] = [
  {
    id: "mahabaleshwar-sahyadri-hills",
    title: "Mahabaleshwar & Sahyadri Plateaus",
    region: "Satara District · Western Ghats",
    category: "Sahyadri & Hill Stations",
    summary:
      "Strawberry farms, misty plateau viewpoints, and forest trails above the Koyna valley. Pair ridge drives with verified local experience filters and offline prep.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Browse Nature Picks",
    href: "/features/localpicks?category=nature",
    isAvailableModule: true,
    imageSrc: "/images/maharashtra/mahabaleshwar-sahyadri.jpg",
    imageAlt: "Misty green valley and forested hills at Mahabaleshwar in the Sahyadri range",
  },
  {
    id: "lonavala-khandala-passes",
    title: "Lonavala & Tiger Valley Corridors",
    region: "Pune–Mumbai Sahyadri Pass",
    category: "Sahyadri & Hill Stations",
    summary:
      "Monsoon waterfalls, mountain passes, and weekend trek gateways between Mumbai and Pune. Check hotspot connectivity and charging stops before heading into the ghats.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Check Connectivity",
    href: "/connectivity",
    isAvailableModule: true,
    imageSrc: "/images/maharashtra/lonavala-hills.jpg",
    imageAlt: "Lush green mountain slopes and mist over Lonavala Sahyadri valley",
  },
  {
    id: "konkan-tarkarli-coast",
    title: "Tarkarli & the Konkan Coastline",
    region: "Sindhudurg District · Konkan",
    category: "Konkan Coast",
    summary:
      "Clear Konkan beaches, palm-lined estuaries, and traditional Malvani coastal kitchens. Decode regional Marathi menus and dietary ingredients with MenuLens.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Open MenuLens",
    href: "/features/menulens",
    isAvailableModule: true,
    imageSrc: "/images/maharashtra/konkan-tarkarli.jpg",
    imageAlt: "Calm turquoise shoreline and coastal palms at Tarkarli on the Konkan coast",
  },
  {
    id: "ajanta-ellora-caves",
    title: "Ellora & Ajanta Rock-Cut Heritage",
    region: "Chhatrapati Sambhajinagar · UNESCO",
    category: "Ancient Heritage",
    summary:
      "Monumental monolithic Kailasa temple carvings at Ellora and painted Buddhist cave sanctuaries at Ajanta. Keep devices charged and maps ready across full-day heritage walks.",
    trustLevel: "Needs verification",
    linkedModuleLabel: "Find PowerMap Stops",
    href: "/features/powermap",
    isAvailableModule: true,
    imageSrc: "/images/maharashtra/ellora-kailasa.jpg",
    imageAlt: "Carved basalt monolithic temple complex at Ellora Caves in Maharashtra",
  },
  {
    id: "ajanta-gorge-frescoes",
    title: "Ajanta Crescent Gorge Sanctuaries",
    region: "Waghora River Bend · Vidarbha Gate",
    category: "Ancient Heritage",
    summary:
      "Horseshoe-shaped rock-cut monasteries renowned for ancient mural craft. Review medical support points and clinic directories before remote regional trips.",
    trustLevel: "Needs verification",
    linkedModuleLabel: "Explore Verified Care",
    href: "/features/verified-care",
    isAvailableModule: true,
    imageSrc: "/images/maharashtra/ajanta-caves.jpg",
    imageAlt: "Rock-cut cave facades curved along the cliffside at Ajanta Caves",
  },
  {
    id: "nashik-ramkund-spiritual",
    title: "Nashik Godavari & Ramkund Ghats",
    region: "Nashik District · Upper Godavari",
    category: "Spiritual Tourism",
    summary:
      "Sacred riverfront ghats, historic stone temples, and Sahyadri pilgrimage circuits. Keep official emergency helplines and safety guidance pinned via Safar Go.",
    trustLevel: "Official source",
    linkedModuleLabel: "Open Safety & Help",
    href: "/features/women-safety",
    isAvailableModule: true,
    imageSrc: "/images/maharashtra/nashik-ramkund.jpg",
    imageAlt: "Historic stone ghats and temples along the Godavari river at Ramkund in Nashik",
  },
  {
    id: "mumbai-coastal-gateway",
    title: "Mumbai Harbor & Colonial Quarter",
    region: "Mumbai · Arabian Seafront",
    category: "Cities & Culture",
    summary:
      "Basalt heritage landmarks, bustling local rail corridors, and international transit gateways. Access flight rights, UPI payment clarity, and safety tools in one place.",
    trustLevel: "Official source",
    linkedModuleLabel: "Flight & Transit Assist",
    href: "/features/flight-assist",
    isAvailableModule: true,
    imageSrc: "/images/maharashtra/mumbai-gateway.jpg",
    imageAlt: "Gateway of India stone arch silhouetted along the morning Mumbai waterfront",
  },
  {
    id: "pune-shaniwar-wada-culture",
    title: "Pune Old Quarter & Deccan Culture",
    region: "Pune · Historic Cultural Capital",
    category: "Cities & Culture",
    summary:
      "Peshwa-era stone fortifications at Shaniwar Wada, heritage peth lanes, and community workshops featured across our Pune-region LocalPicks explorer.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Open LocalPicks",
    href: "/features/localpicks",
    isAvailableModule: true,
    imageSrc: "/images/maharashtra/pune-shaniwar-wada.jpg",
    imageAlt: "Historic stone fortification gateway of Shaniwar Wada in Pune",
  },
  {
    id: "warli-art-traditions",
    title: "Warli Art & Maharashtrian Folk Craft",
    region: "Palghar, Dahanu & Rural Clusters",
    category: "Art & Traditions",
    summary:
      "Geometric white rice-paste paintings celebrating harvest rhythms, forests, and community dances—inspiring Safar Go’s clean Maharashtrian line motifs.",
    trustLevel: "Sample / demo data",
    linkedModuleLabel: "Explore Craft Picks",
    href: "/features/localpicks?category=craft",
    isAvailableModule: true,
    imageSrc: "/images/maharashtra/warli-art.jpg",
    imageAlt: "Traditional Warli geometric white-on-ochre tribal painting depicting village life",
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
