import type { FactRecord, PlaceType, ReportRecord, SourceRecord } from "../types";

export interface SeedPlaceRow {
  id: string;
  type: PlaceType;
  name: string;
  address: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  is_demo: boolean;
  created_at: string;
}

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000099";
export const DEMO_ADMIN_ID = "00000000-0000-4000-8000-000000000001";

export const DEMO_SOURCES: SourceRecord[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    name: "Travelerly Demo Field Check",
    type: "demo_manual",
    url: null,
    licence: "Demo Data Only",
    fetched_at: "2026-12-10T09:00:00Z",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    name: "Demo Community Submission",
    type: "community_unverified",
    url: null,
    licence: "Demo Data Only",
    fetched_at: "2026-12-18T14:30:00Z",
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    name: "Travelerly Admin-Verified Community Report",
    type: "community_verified",
    url: null,
    licence: "CC-BY-4.0",
    fetched_at: "2026-12-20T10:00:00Z",
  },
];

// ALL demo places use invented names and is_demo: true.
// Never attach invented facts to real, named places.
export const DEMO_PLACES: SeedPlaceRow[] = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    type: "wifi",
    name: "Deccan Courtyard Cafe (Demo)",
    address: "14 Lane 3, Demo FC Road, Shivajinagar",
    city: "Pune",
    state: "Maharashtra",
    lat: 18.5236,
    lng: 73.8415,
    is_demo: true,
    created_at: "2026-12-01T08:00:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    type: "doctor",
    name: "Banyan Care Clinic (Demo)",
    address: "88 Demo Prabhat Road, Erandwane",
    city: "Pune",
    state: "Maharashtra",
    lat: 18.5138,
    lng: 73.8331,
    is_demo: true,
    created_at: "2026-12-02T08:00:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000003",
    type: "charging",
    name: "Swargate Transit Lounge (Demo)",
    address: "Bay 2, Demo South Concourse, Swargate",
    city: "Pune",
    state: "Maharashtra",
    lat: 18.5018,
    lng: 73.8582,
    is_demo: true,
    created_at: "2026-12-03T08:00:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000004",
    type: "access",
    name: "Wada Heritage Library (Demo)",
    address: "22 Demo Laxmi Path, Sadashiv Peth",
    city: "Pune",
    state: "Maharashtra",
    lat: 18.5112,
    lng: 73.8479,
    is_demo: true,
    created_at: "2026-12-04T08:00:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000005",
    type: "wifi",
    name: "Kalyani Veranda Roasters (Demo)",
    address: "7 Demo North Main, Koregaon Park",
    city: "Pune",
    state: "Maharashtra",
    lat: 18.5362,
    lng: 73.8935,
    is_demo: true,
    created_at: "2026-12-05T08:00:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000006",
    type: "doctor",
    name: "Sahyadri Women & Travel Clinic (Demo)",
    address: "41 Demo Bhandarkar Lane, Deccan",
    city: "Pune",
    state: "Maharashtra",
    lat: 18.5194,
    lng: 73.8364,
    is_demo: true,
    created_at: "2026-12-06T08:00:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000007",
    type: "charging",
    name: "Camp Bookshop Hub (Demo)",
    address: "19 Demo East Street, Camp",
    city: "Pune",
    state: "Maharashtra",
    lat: 18.5159,
    lng: 73.8788,
    is_demo: true,
    created_at: "2026-12-07T08:00:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000008",
    type: "access",
    name: "Aundh Step-Free Community Hall (Demo)",
    address: "5 Demo Parihar Square, Aundh",
    city: "Pune",
    state: "Maharashtra",
    lat: 18.5582,
    lng: 73.8077,
    is_demo: true,
    created_at: "2026-12-08T08:00:00Z",
  },
];

const SRC_FIELD = DEMO_SOURCES[0]!;
const SRC_COMM = DEMO_SOURCES[1]!;

function fact(
  id: string,
  place_id: string,
  key: string,
  value: FactRecord["value"],
  unit: string | null,
  status: FactRecord["status"],
  source: SourceRecord | null,
  checked_at: string | null
): FactRecord {
  return {
    id,
    place_id,
    key,
    value,
    unit,
    status,
    source_id: source?.id ?? null,
    source_name: source?.name ?? null,
    source_url: source?.url ?? null,
    source_licence: source?.licence ?? null,
    checked_at,
  };
}

export const DEMO_FACTS: FactRecord[] = [
  // Deccan Courtyard Cafe (WiFi)
  fact("30000000-0000-4000-8000-000000000001", "20000000-0000-4000-8000-000000000001", "download_mbps", 42, "Mbps", "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000002", "20000000-0000-4000-8000-000000000001", "sign_in", "Password from counter", null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000003", "20000000-0000-4000-8000-000000000001", "paid", false, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000004", "20000000-0000-4000-8000-000000000001", "step_free", true, null, "needs_verification", SRC_COMM, "2026-12-18T14:30:00Z"),
  fact("30000000-0000-4000-8000-000000000005", "20000000-0000-4000-8000-000000000001", "lift", null, null, "unknown", null, null),
  fact("30000000-0000-4000-8000-000000000006", "20000000-0000-4000-8000-000000000001", "socket_type", "Type D / USB-C", null, "needs_verification", SRC_COMM, "2026-12-18T14:30:00Z"),

  // Banyan Care Clinic (Doctor)
  fact("30000000-0000-4000-8000-000000000007", "20000000-0000-4000-8000-000000000002", "speciality", "General Medicine", null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000008", "20000000-0000-4000-8000-000000000002", "languages", ["English", "Marathi", "Hindi"], null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000009", "20000000-0000-4000-8000-000000000002", "fee_min", 400, "INR", "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000010", "20000000-0000-4000-8000-000000000002", "fee_max", 700, "INR", "needs_verification", SRC_COMM, "2026-12-18T14:30:00Z"),
  fact("30000000-0000-4000-8000-000000000011", "20000000-0000-4000-8000-000000000002", "cashless", true, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000012", "20000000-0000-4000-8000-000000000002", "ramp", true, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000013", "20000000-0000-4000-8000-000000000002", "accessible_toilet", null, null, "unknown", null, null),

  // Swargate Transit Lounge (Charging)
  fact("30000000-0000-4000-8000-000000000014", "20000000-0000-4000-8000-000000000003", "socket_type", "Type D & C", null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000015", "20000000-0000-4000-8000-000000000003", "count", 8, "ports", "needs_verification", SRC_COMM, "2026-12-18T14:30:00Z"),
  fact("30000000-0000-4000-8000-000000000016", "20000000-0000-4000-8000-000000000003", "working", 6, "ports", "needs_verification", SRC_COMM, "2026-12-18T14:30:00Z"),
  fact("30000000-0000-4000-8000-000000000017", "20000000-0000-4000-8000-000000000003", "step_free", true, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000034", "20000000-0000-4000-8000-000000000003", "lift", null, null, "unknown", null, null),

  // Wada Heritage Library (Access)
  fact("30000000-0000-4000-8000-000000000018", "20000000-0000-4000-8000-000000000004", "step_free", false, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000019", "20000000-0000-4000-8000-000000000004", "ramp", true, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000020", "20000000-0000-4000-8000-000000000004", "lift", true, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000021", "20000000-0000-4000-8000-000000000004", "accessible_toilet", true, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000022", "20000000-0000-4000-8000-000000000004", "door_width_cm", 92, "cm", "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000023", "20000000-0000-4000-8000-000000000004", "parking", true, null, "needs_verification", SRC_COMM, "2026-12-18T14:30:00Z"),

  // Kalyani Veranda Roasters (WiFi)
  fact("30000000-0000-4000-8000-000000000024", "20000000-0000-4000-8000-000000000005", "download_mbps", null, "Mbps", "unknown", null, null),
  fact("30000000-0000-4000-8000-000000000025", "20000000-0000-4000-8000-000000000005", "sign_in", "SMS OTP", null, "needs_verification", SRC_COMM, "2026-12-18T14:30:00Z"),
  fact("30000000-0000-4000-8000-000000000026", "20000000-0000-4000-8000-000000000005", "paid", false, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000027", "20000000-0000-4000-8000-000000000005", "lift", null, null, "unknown", null, null),

  // Sahyadri Women & Travel Clinic (Doctor)
  fact("30000000-0000-4000-8000-000000000028", "20000000-0000-4000-8000-000000000006", "speciality", "Gynaecology & Travel Health", null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000029", "20000000-0000-4000-8000-000000000006", "languages", ["English", "Hindi", "Marathi", "French"], null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000030", "20000000-0000-4000-8000-000000000006", "fee_min", 600, "INR", "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000031", "20000000-0000-4000-8000-000000000006", "fee_max", 900, "INR", "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000032", "20000000-0000-4000-8000-000000000006", "cashless", false, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),
  fact("30000000-0000-4000-8000-000000000033", "20000000-0000-4000-8000-000000000006", "step_free", true, null, "verified", SRC_FIELD, "2026-12-10T09:00:00Z"),

  // Camp Bookshop Hub (Charging)
  fact("30000000-0000-4000-8000-000000000035", "20000000-0000-4000-8000-000000000007", "socket_type", "Type D / 3-pin", null, "verified", SRC_FIELD, "2026-12-12T11:00:00Z"),
  fact("30000000-0000-4000-8000-000000000036", "20000000-0000-4000-8000-000000000007", "count", 4, "ports", "verified", SRC_FIELD, "2026-12-12T11:00:00Z"),
  fact("30000000-0000-4000-8000-000000000037", "20000000-0000-4000-8000-000000000007", "working", 4, "ports", "verified", SRC_FIELD, "2026-12-12T11:00:00Z"),
  fact("30000000-0000-4000-8000-000000000038", "20000000-0000-4000-8000-000000000007", "download_mbps", 28, "Mbps", "needs_verification", SRC_COMM, "2026-12-19T12:00:00Z"),
  fact("30000000-0000-4000-8000-000000000039", "20000000-0000-4000-8000-000000000007", "paid", false, null, "verified", SRC_FIELD, "2026-12-12T11:00:00Z"),

  // Aundh Step-Free Community Hall (Access)
  fact("30000000-0000-4000-8000-000000000040", "20000000-0000-4000-8000-000000000008", "step_free", true, null, "verified", SRC_FIELD, "2026-12-14T10:00:00Z"),
  fact("30000000-0000-4000-8000-000000000041", "20000000-0000-4000-8000-000000000008", "ramp", true, null, "verified", SRC_FIELD, "2026-12-14T10:00:00Z"),
  fact("30000000-0000-4000-8000-000000000042", "20000000-0000-4000-8000-000000000008", "accessible_toilet", true, null, "verified", SRC_FIELD, "2026-12-14T10:00:00Z"),
  fact("30000000-0000-4000-8000-000000000043", "20000000-0000-4000-8000-000000000008", "parking", true, null, "verified", SRC_FIELD, "2026-12-14T10:00:00Z"),
  fact("30000000-0000-4000-8000-000000000044", "20000000-0000-4000-8000-000000000008", "door_width_cm", 96, "cm", "verified", SRC_FIELD, "2026-12-14T10:00:00Z"),
  fact("30000000-0000-4000-8000-000000000045", "20000000-0000-4000-8000-000000000008", "lift", true, null, "verified", SRC_FIELD, "2026-12-14T10:00:00Z"),
];

export const DEMO_INITIAL_REPORTS: ReportRecord[] = [
  {
    id: "40000000-0000-4000-8000-000000000001",
    place_id: "20000000-0000-4000-8000-000000000003",
    place_name: "Swargate Transit Lounge (Demo)",
    fact_id: "30000000-0000-4000-8000-000000000016",
    fact_key: "working",
    user_id: DEMO_USER_ID,
    user_name: "Demo Traveller",
    value: 5,
    previous_value: 6,
    previous_status: "needs_verification",
    note: "One Type D socket on the left wall was loose during morning check.",
    status: "pending",
    created_at: "2026-12-22T07:45:00Z",
  },
];
