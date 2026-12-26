import type { FactStatus, PlaceType } from "./types";

export interface FactKeyMeta {
  key: string;
  label: string;
  category: "doctor" | "wifi" | "charging" | "access";
  unit: string | null;
  inputType: "text" | "number" | "boolean" | "list";
  placeholder: string;
}

export const FACT_KEY_CATALOG: readonly FactKeyMeta[] = [
  // Doctor
  {
    key: "speciality",
    label: "Speciality",
    category: "doctor",
    unit: null,
    inputType: "text",
    placeholder: "e.g. General Medicine",
  },
  {
    key: "languages",
    label: "Languages spoken",
    category: "doctor",
    unit: null,
    inputType: "list",
    placeholder: "e.g. English, Marathi, Hindi",
  },
  {
    key: "fee_min",
    label: "Consultation fee (min)",
    category: "doctor",
    unit: "INR",
    inputType: "number",
    placeholder: "e.g. 400",
  },
  {
    key: "fee_max",
    label: "Consultation fee (max)",
    category: "doctor",
    unit: "INR",
    inputType: "number",
    placeholder: "e.g. 800",
  },
  {
    key: "cashless",
    label: "Cashless accepted",
    category: "doctor",
    unit: null,
    inputType: "boolean",
    placeholder: "Yes or No",
  },
  // WiFi
  {
    key: "download_mbps",
    label: "WiFi download speed",
    category: "wifi",
    unit: "Mbps",
    inputType: "number",
    placeholder: "e.g. 25",
  },
  {
    key: "sign_in",
    label: "WiFi sign-in method",
    category: "wifi",
    unit: null,
    inputType: "text",
    placeholder: "e.g. Password from counter",
  },
  {
    key: "paid",
    label: "Paid WiFi",
    category: "wifi",
    unit: null,
    inputType: "boolean",
    placeholder: "Yes or No",
  },
  // Charging
  {
    key: "socket_type",
    label: "Socket type",
    category: "charging",
    unit: null,
    inputType: "text",
    placeholder: "e.g. Type D / USB-C",
  },
  {
    key: "count",
    label: "Total charging ports",
    category: "charging",
    unit: "ports",
    inputType: "number",
    placeholder: "e.g. 8",
  },
  {
    key: "working",
    label: "Working charging ports",
    category: "charging",
    unit: "ports",
    inputType: "number",
    placeholder: "e.g. 6",
  },
  // Access
  {
    key: "step_free",
    label: "Step-free entry",
    category: "access",
    unit: null,
    inputType: "boolean",
    placeholder: "Yes or No",
  },
  {
    key: "ramp",
    label: "Ramp available",
    category: "access",
    unit: null,
    inputType: "boolean",
    placeholder: "Yes or No",
  },
  {
    key: "lift",
    label: "Lift / elevator",
    category: "access",
    unit: null,
    inputType: "boolean",
    placeholder: "Yes or No",
  },
  {
    key: "accessible_toilet",
    label: "Accessible toilet",
    category: "access",
    unit: null,
    inputType: "boolean",
    placeholder: "Yes or No",
  },
  {
    key: "door_width_cm",
    label: "Door width",
    category: "access",
    unit: "cm",
    inputType: "number",
    placeholder: "e.g. 90",
  },
  {
    key: "parking",
    label: "Accessible parking",
    category: "access",
    unit: null,
    inputType: "boolean",
    placeholder: "Yes or No",
  },
] as const;

export const FACT_KEY_MAP = new Map(
  FACT_KEY_CATALOG.map((meta) => [meta.key, meta])
);

export const PLACE_TYPE_LABELS: Record<PlaceType, string> = {
  doctor: "Doctors & Clinics",
  wifi: "WiFi Spots",
  charging: "Charging Points",
  access: "Accessible Places",
  hospital: "Hospitals",
  cafe: "Cafes",
  stay: "Stays",
  transit: "Transit Hubs",
};

export interface FilterChipDefinition {
  id: string;
  label: string;
  description: string;
  factKey: string;
  match: (value: unknown) => boolean;
}

/**
 * Trust rule: Filters match KNOWN facts only (status !== 'unknown' and value !== null).
 * Unknown stays unknown and is excluded when filtering.
 */
export const EXPLORE_FILTERS: readonly FilterChipDefinition[] = [
  {
    id: "step_free",
    label: "Step-free entry",
    description: "Known step-free entrance",
    factKey: "step_free",
    match: (v) => v === true,
  },
  {
    id: "lift",
    label: "Elevator",
    description: "Known lift / elevator access",
    factKey: "lift",
    match: (v) => v === true,
  },
  {
    id: "ramp",
    label: "Ramp",
    description: "Known ramp at entrance",
    factKey: "ramp",
    match: (v) => v === true,
  },
  {
    id: "accessible_toilet",
    label: "Accessible toilet",
    description: "Known accessible restroom",
    factKey: "accessible_toilet",
    match: (v) => v === true,
  },
  {
    id: "free_wifi",
    label: "Free WiFi",
    description: "Known unpaid WiFi",
    factKey: "paid",
    match: (v) => v === false,
  },
  {
    id: "fast_wifi",
    label: "WiFi 25+ Mbps",
    description: "Known download speed >= 25 Mbps",
    factKey: "download_mbps",
    match: (v) => typeof v === "number" && v >= 25,
  },
  {
    id: "cashless",
    label: "Cashless doctor",
    description: "Known cashless / digital billing",
    factKey: "cashless",
    match: (v) => v === true,
  },
  {
    id: "parking",
    label: "Accessible parking",
    description: "Known parking space available",
    factKey: "parking",
    match: (v) => v === true,
  },
] as const;

export const STATUS_COPY: Record<
  FactStatus,
  { label: string; shortLabel: string; description: string }
> = {
  verified: {
    label: "Verified",
    shortLabel: "Verified",
    description: "Checked against a named source or approved by a Travelerly admin.",
  },
  needs_verification: {
    label: "Needs verification",
    shortLabel: "Needs verification",
    description: "Submitted or imported, waiting for an admin check.",
  },
  unknown: {
    label: "Unknown",
    shortLabel: "Unknown",
    description: "Not yet checked. Excluded from matching filters.",
  },
};

export const EMERGENCY_HELPLINES = [
  {
    number: "112",
    label: "National Emergency",
    subtitle: "Police, Ambulance & Fire — 24×7 across India",
    category: "All emergencies",
  },
  {
    number: "181",
    label: "Women Helpline",
    subtitle: "Immediate support and safety response — 24×7",
    category: "Women & solo safety",
  },
  {
    number: "1363",
    label: "Tourist Helpline",
    subtitle: "Ministry of Tourism multilingual travel help — 24×7",
    category: "Foreign & interstate visitors",
  },
  {
    number: "139",
    label: "Railway Helpline",
    subtitle: "Train security, medical help and passenger enquiries",
    category: "Rail travel",
  },
] as const;

export const LAUNCH_CITY = {
  name: "Pune",
  state: "Maharashtra",
  center: { lat: 18.5204, lng: 73.8567 },
  defaultZoom: 12.5,
} as const;

export const AVAILABLE_CITIES = [
  { name: "Pune", state: "Maharashtra", ready: true },
  { name: "Jaipur", state: "Rajasthan", ready: false },
  { name: "Kochi", state: "Kerala", ready: false },
  { name: "Shimla", state: "Himachal Pradesh", ready: false },
] as const;
