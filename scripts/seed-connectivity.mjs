import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const idx = trimmed.indexOf("=");
    if (idx === -1) {
      continue;
    }
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (!(key in process.env) || !process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local. " +
      "Set SUPABASE_SERVICE_ROLE_KEY temporarily to run the CLI seed, or execute supabase/seed.sql in the Supabase SQL Editor.",
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const SEED_LOCATIONS = [
  {
    slug: "pune-airport-lohegaon",
    name: "Pune International Airport — Arrivals & Departures Hub",
    category: "Airport",
    description:
      "Primary transit hub offering OTP-gated terminal WiFi, arrival telecom counters, and offline transit map signage.",
    address: "New Airport Rd, Lohegaon, Pune 411032 (Demo Entry)",
    area: "Lohegaon / Viman Nagar",
    city: "Pune",
    latitude: 18.5822,
    longitude: 73.9197,
    internet_speed_mbps: 48,
    upload_speed_mbps: 22,
    reliability_score: 86,
    security_level: "portal",
    security_summary: "Captive portal via SMS OTP",
    security_recommendation: "Use a VPN for banking or sensitive work over airport WiFi.",
    charging_available: true,
    charging_notes: "Charging kiosks at departure gates",
    seating_available: true,
    seating_notes: "Lounge and gate waiting benches",
    wifi_available: true,
    esim_available: true,
    local_sim_available: true,
    offline_friendly: true,
    hours: "24 hours (Demo schedule)",
    amenities: ["24/7 access", "SIM pickup counters", "Flight info screens", "Restrooms"],
    tags: ["airport", "pune airport", "sim", "esim", "otp wifi", "arrivals", "lohegaon"],
    last_tested_at: "2026-12-12T10:00:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "koregaon-park-roastery",
    name: "Koregaon Park Brew & Work Café",
    category: "Café",
    description:
      "Quiet neighborhood coffee roastery popular with remote travelers for stable fiber upload speeds and ample desk space.",
    address: "Lane 7, Koregaon Park, Pune 411001 (Demo Entry)",
    area: "Koregaon Park",
    city: "Pune",
    latitude: 18.5362,
    longitude: 73.894,
    internet_speed_mbps: 92,
    upload_speed_mbps: 54,
    reliability_score: 95,
    security_level: "encrypted",
    security_summary: "WPA2/WPA3 password-protected",
    security_recommendation: "Password provided on receipt; safe for routine video calls.",
    charging_available: true,
    charging_notes: "Power outlets at most indoor tables",
    seating_available: true,
    seating_notes: "Spacious indoor & shaded patio seating",
    wifi_available: true,
    esim_available: false,
    local_sim_available: false,
    offline_friendly: false,
    hours: "07:30 – 22:30 (Demo schedule)",
    amenities: ["Dual-band WiFi", "Power outlets", "Quiet morning hours", "Espresso bar"],
    tags: ["cafe", "coffee", "koregaon park", "remote work", "video calls", "fast wifi"],
    last_tested_at: "2026-12-14T09:30:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "baner-work-lounge",
    name: "Baner High Street Coworking Lounge",
    category: "Coworking",
    description:
      "Day-pass coworking lounge with redundant fiber lines, quiet phone booths, and fast local caching for offline map downloads.",
    address: "Baner High Street, Baner, Pune 411045 (Demo Entry)",
    area: "Baner",
    city: "Pune",
    latitude: 18.559,
    longitude: 73.7868,
    internet_speed_mbps: 140,
    upload_speed_mbps: 95,
    reliability_score: 97,
    security_level: "encrypted",
    security_summary: "WPA3 enterprise guest VLAN",
    security_recommendation: "Client isolation enabled on guest SSID.",
    charging_available: true,
    charging_notes: "Universal power strips at every desk",
    seating_available: true,
    seating_notes: "Dedicated ergonomic work desks",
    wifi_available: true,
    esim_available: false,
    local_sim_available: false,
    offline_friendly: true,
    hours: "08:00 – 21:00 (Demo schedule)",
    amenities: ["Redundant ISP", "Phone booths", "Universal sockets", "Filtered water"],
    tags: ["coworking", "baner", "fiber", "meetings", "offline downloads", "day pass"],
    last_tested_at: "2026-12-15T11:00:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "camp-mg-telecom-hub",
    name: "MG Road Connectivity & SIM Hub",
    category: "Connectivity Hub",
    description:
      "Central connectivity service point for passport-verified tourist SIM activation, eSIM QR troubleshooting, and quick WiFi access.",
    address: "Mahatma Gandhi Road, Camp, Pune 411001 (Demo Entry)",
    area: "Camp / MG Road",
    city: "Pune",
    latitude: 18.5158,
    longitude: 73.8794,
    internet_speed_mbps: 64,
    upload_speed_mbps: 28,
    reliability_score: 89,
    security_level: "encrypted",
    security_summary: "WPA2 retail guest network",
    security_recommendation: "Suitable for eSIM QR activation and account setup.",
    charging_available: true,
    charging_notes: "USB & wall charging counter",
    seating_available: true,
    seating_notes: "Waiting bench and service desks",
    wifi_available: true,
    esim_available: true,
    local_sim_available: true,
    offline_friendly: false,
    hours: "09:30 – 20:30 (Demo schedule)",
    amenities: ["Passport KYC desk", "eSIM QR support", "Device charging", "Multilingual staff"],
    tags: ["sim", "local sim", "esim", "mg road", "camp", "kyc", "telecom", "activation"],
    last_tested_at: "2026-12-11T14:00:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "shivajinagar-transit-hotel",
    name: "Shivajinagar Heritage Business Hotel",
    category: "Hotel",
    description:
      "Central business hotel near Shivajinagar rail and metro connections with dependable lobby WiFi for registered guests and café patrons.",
    address: "Jangli Maharaj Rd, Shivajinagar, Pune 411005 (Demo Entry)",
    area: "Shivajinagar",
    city: "Pune",
    latitude: 18.5266,
    longitude: 73.8467,
    internet_speed_mbps: 78,
    upload_speed_mbps: 42,
    reliability_score: 91,
    security_level: "portal",
    security_summary: "Room/lobby voucher login",
    security_recommendation: "Avoid sensitive logins on shared lobby portal without VPN.",
    charging_available: true,
    charging_notes: "Lobby lounge power outlets",
    seating_available: true,
    seating_notes: "Business lounge armchairs & tables",
    wifi_available: true,
    esim_available: false,
    local_sim_available: false,
    offline_friendly: false,
    hours: "24 hours lobby access (Demo schedule)",
    amenities: ["Lobby café", "Backup power", "Metro proximity", "Luggage storage"],
    tags: ["hotel", "shivajinagar", "jm road", "metro", "business lounge", "wifi"],
    last_tested_at: "2026-12-09T16:15:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "viman-nagar-courtyard-hotel",
    name: "Viman Nagar Airport Transit Hotel",
    category: "Hotel",
    description:
      "Airport-adjacent transit hotel offering reliable WiFi for late arrivals downloading eSIM profiles and booking morning cabs.",
    address: "Symbiosis Rd, Viman Nagar, Pune 411014 (Demo Entry)",
    area: "Viman Nagar",
    city: "Pune",
    latitude: 18.5679,
    longitude: 73.9143,
    internet_speed_mbps: 85,
    upload_speed_mbps: 45,
    reliability_score: 92,
    security_level: "encrypted",
    security_summary: "WPA2 guest passkey",
    security_recommendation: "Steady upload speeds for late-night check-ins and eSIM setup.",
    charging_available: true,
    charging_notes: "Outlets along lounge banquette",
    seating_available: true,
    seating_notes: "24-hour lobby work tables",
    wifi_available: true,
    esim_available: true,
    local_sim_available: false,
    offline_friendly: false,
    hours: "24 hours (Demo schedule)",
    amenities: ["10 min to airport", "24/7 lobby coffee", "Backup generator", "Printing"],
    tags: ["hotel", "viman nagar", "airport", "esim", "late night", "wifi"],
    last_tested_at: "2026-12-13T19:00:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "fc-road-study-cafe",
    name: "FC Road Late-Night Study Café",
    category: "Café",
    description:
      "Student-friendly café along FC Road with affordable snacks, steady daytime WiFi, and central bus access.",
    address: "Fergusson College Rd, Deccan Gymkhana, Pune 411004 (Demo Entry)",
    area: "FC Road / Deccan",
    city: "Pune",
    latitude: 18.5226,
    longitude: 73.8414,
    internet_speed_mbps: 55,
    upload_speed_mbps: 30,
    reliability_score: 84,
    security_level: "encrypted",
    security_summary: "WPA2 shared café password",
    security_recommendation: "Moderate evening congestion; best before 18:00 for calls.",
    charging_available: true,
    charging_notes: "Wall sockets along perimeter booths",
    seating_available: true,
    seating_notes: "Compact two-person & communal tables",
    wifi_available: true,
    esim_available: false,
    local_sim_available: false,
    offline_friendly: false,
    hours: "08:00 – 23:30 (Demo schedule)",
    amenities: ["Late evening hours", "Perimeter outlets", "Budget menu"],
    tags: ["cafe", "fc road", "deccan", "study", "evening", "wifi"],
    last_tested_at: "2026-12-08T12:30:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "hinjewadi-tech-cafe",
    name: "Hinjewadi Phase 1 Tech Hub Café",
    category: "Café",
    description:
      "High-bandwidth work café serving Pune's IT corridor with backup power and fast downloads for offline travel packs.",
    address: "Rajiv Gandhi Infotech Park Phase 1, Hinjewadi, Pune 411057 (Demo Entry)",
    area: "Hinjewadi",
    city: "Pune",
    latitude: 18.5913,
    longitude: 73.7389,
    internet_speed_mbps: 110,
    upload_speed_mbps: 70,
    reliability_score: 93,
    security_level: "encrypted",
    security_summary: "WPA2/WPA3 segmented guest WiFi",
    security_recommendation: "Reliable for large package downloads and offline map caching.",
    charging_available: true,
    charging_notes: "Power outlets at every booth",
    seating_available: true,
    seating_notes: "Large indoor work tables",
    wifi_available: true,
    esim_available: false,
    local_sim_available: false,
    offline_friendly: true,
    hours: "08:00 – 22:00 (Demo schedule)",
    amenities: ["Power backup", "High upload speed", "Booth seating", "Parking"],
    tags: ["cafe", "hinjewadi", "tech park", "offline", "fast wifi", "work"],
    last_tested_at: "2026-12-14T15:00:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "kothrud-public-library",
    name: "Kothrud Public Library & Offline Map Point",
    category: "Library",
    description:
      "Calm public reading library suitable for downloading offline Pune maps, transit timetables, and translation packs.",
    address: "Paud Rd, Kothrud, Pune 411038 (Demo Entry)",
    area: "Kothrud",
    city: "Pune",
    latitude: 18.5074,
    longitude: 73.8077,
    internet_speed_mbps: 42,
    upload_speed_mbps: 18,
    reliability_score: 81,
    security_level: "open",
    security_summary: "Open public reading-room WiFi",
    security_recommendation: "Open network — keep device firewall and VPN active.",
    charging_available: true,
    charging_notes: "Limited shared wall outlets",
    seating_available: true,
    seating_notes: "Quiet reading desks",
    wifi_available: true,
    esim_available: false,
    local_sim_available: false,
    offline_friendly: true,
    hours: "09:00 – 20:00 (Demo schedule)",
    amenities: ["Library quiet zone", "Metro station nearby", "Offline prep station"],
    tags: ["library", "kothrud", "offline", "maps", "quiet", "study", "wifi"],
    last_tested_at: "2026-12-06T11:30:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "deccan-city-central-library",
    name: "Deccan Gymkhana Civic Study Library",
    category: "Library",
    description:
      "Central neighborhood library offering study tables, public WiFi for map caching, and quiet reading areas.",
    address: "Bhandarkar Rd, Deccan Gymkhana, Pune 411004 (Demo Entry)",
    area: "Deccan Gymkhana",
    city: "Pune",
    latitude: 18.5186,
    longitude: 73.8351,
    internet_speed_mbps: 50,
    upload_speed_mbps: 24,
    reliability_score: 85,
    security_level: "portal",
    security_summary: "Visitor pass portal registration",
    security_recommendation: "Sign in with guest pass and avoid unencrypted HTTP traffic.",
    charging_available: false,
    charging_notes: "Charging restricted to designated media desks",
    seating_available: true,
    seating_notes: "Long wooden study tables",
    wifi_available: true,
    esim_available: false,
    local_sim_available: false,
    offline_friendly: true,
    hours: "08:30 – 19:30 (Demo schedule)",
    amenities: ["Reading hall", "Offline reference guides", "Central bus access"],
    tags: ["library", "deccan", "study hall", "offline", "wifi"],
    last_tested_at: "2026-12-10T10:45:00Z",
    verification_status: "simulated",
    is_demo: true,
    is_published: true,
  },
];

const SEED_PLANS = [
  {
    slug: "demo-esim-pune-short",
    provider_name: "Demo eSIM Provider A",
    plan_type: "esim",
    country: "India",
    data_amount: "3 GB high-speed",
    validity_days: 5,
    price: 6.0,
    currency: "USD",
    purchase_url: null,
    description:
      "Pune Quick Stay eSIM (Demo) — QR activation requires a temporary WiFi connection at arrival.",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "demo-esim-india-nomad",
    provider_name: "Demo eSIM Provider B",
    plan_type: "esim",
    country: "India",
    data_amount: "10 GB + hotspot",
    validity_days: 15,
    price: 14.0,
    currency: "USD",
    purchase_url: null,
    description:
      "India Traveler 10 GB eSIM (Demo) — Suitable for multi-city rail travel and navigation apps.",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "demo-local-sim-tourist",
    provider_name: "Demo Local Carrier Counter",
    plan_type: "local_sim",
    country: "India",
    data_amount: "1.5 GB / day + local calls",
    validity_days: 28,
    price: 450.0,
    currency: "INR",
    purchase_url: null,
    description:
      "Tourist Prepaid Starter Pack (Demo) — Requires passport, visa copy, and digital KYC verification at an authorized counter.",
    is_demo: true,
    is_published: true,
  },
  {
    slug: "demo-local-sim-airport",
    provider_name: "Demo Airport Arrival Desk",
    plan_type: "local_sim",
    country: "India",
    data_amount: "2 GB / day",
    validity_days: 14,
    price: 600.0,
    currency: "INR",
    purchase_url: null,
    description:
      "Arrival Express SIM / eSIM Bundle (Demo) — Activation can take 15–60 minutes after KYC verification.",
    is_demo: true,
    is_published: true,
  },
];

async function run() {
  const { error: locErr } = await supabase
    .from("connectivity_locations")
    .upsert(SEED_LOCATIONS, { onConflict: "slug" });

  if (locErr) {
    throw new Error(`Failed seeding connectivity_locations: ${locErr.message}`);
  }

  const { error: planErr } = await supabase
    .from("connectivity_plans")
    .upsert(SEED_PLANS, { onConflict: "slug" });

  if (planErr) {
    throw new Error(`Failed seeding connectivity_plans: ${planErr.message}`);
  }

  console.log(
    `Seeded ${SEED_LOCATIONS.length} demo locations and ${SEED_PLANS.length} demo connectivity plans cleanly.`,
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
