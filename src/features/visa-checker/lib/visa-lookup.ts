import {
  CURATED_VISAS,
  INDIA_EVISA_FEES,
  INDIA_EVISA_PORTAL_URL,
  MEA_OUTBOUND,
  MEA_VISA_FACILITY_URL,
} from "../data/visas-official-data";
import type {
  MeaEntryType,
  VisaChecklistResult,
  VisaPurpose,
  VisaQueryInput,
  VisaQueryParseResult,
  VisaSourceStatus,
  VisaTravelMode,
} from "../types";

export const MODE_OPTIONS: readonly {
  id: VisaTravelMode;
  label: string;
  selectionLabel: string;
}[] = [
  {
    id: "outbound",
    label: "Indian passport going abroad",
    selectionLabel: "Destination",
  },
  {
    id: "inbound",
    label: "Foreign visitor to India",
    selectionLabel: "Your passport / nationality",
  },
  {
    id: "domestic",
    label: "Permits within India",
    selectionLabel: "State / territory",
  },
];

export const PURPOSE_OPTIONS: readonly { id: VisaPurpose; label: string }[] = [
  { id: "tourism", label: "Tourism" },
  { id: "business", label: "Business" },
  { id: "medical", label: "Medical" },
];

export const DEFAULT_VISA_QUERY: VisaQueryInput = {
  mode: "outbound",
  country: "United Kingdom",
  purpose: "tourism",
};

const VALID_MODES = new Set<VisaTravelMode>(["outbound", "inbound", "domestic"]);
const VALID_PURPOSES = new Set<VisaPurpose>(["tourism", "business", "medical"]);

const NAMED_HTML_ENTITIES: Record<string, string> = {
  "&rsquo;": "’",
  "&lsquo;": "‘",
  "&ldquo;": "“",
  "&rdquo;": "”",
  "&apos;": "'",
  "&quot;": '"',
  "&amp;": "&",
  "&nbsp;": " ",
  "&ndash;": "–",
  "&mdash;": "—",
  "&lt;": "<",
  "&gt;": ">",
};

/**
 * Safely decodes HTML character entities extracted from official government tables
 * so raw tokens such as `&rsquo;` are never shown in UI copy.
 */
export function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&(?:rsquo|lsquo|ldquo|rdquo|apos|quot|amp|nbsp|ndash|mdash|lt|gt);/gi, (match) => {
      return NAMED_HTML_ENTITIES[match.toLowerCase()] ?? match;
    })
    .replace(/&#(\d+);/g, (_match, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : _match;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : _match;
    });
}

const OUTBOUND_COUNTRY_OPTIONS: readonly string[] = Array.from(
  new Set([
    ...CURATED_VISAS.filter((record) => record.passport === "India").map(
      (record) => record.destination,
    ),
    ...MEA_OUTBOUND.map((record) => record.destination),
  ]),
).sort((a, b) => a.localeCompare(b));

const INBOUND_NATIONALITY_OPTIONS: readonly string[] = INDIA_EVISA_FEES.map(
  (record) => record.passport,
).sort((a, b) => a.localeCompare(b));

const DOMESTIC_STATE_OPTIONS: readonly string[] = CURATED_VISAS.filter(
  (record) => record.passport === "India (Domestic)",
).map((record) => record.destination);

export function getCountryOptionsForMode(mode: VisaTravelMode): readonly string[] {
  if (mode === "inbound") return INBOUND_NATIONALITY_OPTIONS;
  if (mode === "domestic") return DOMESTIC_STATE_OPTIONS;
  return OUTBOUND_COUNTRY_OPTIONS;
}

export function getDefaultCountryForMode(mode: VisaTravelMode): string {
  if (mode === "inbound") {
    return (
      INBOUND_NATIONALITY_OPTIONS.find((item) => item === "United Kingdom (UK)") ??
      INBOUND_NATIONALITY_OPTIONS[0] ??
      "United Kingdom (UK)"
    );
  }
  if (mode === "domestic") {
    return DOMESTIC_STATE_OPTIONS[0] ?? "Nagaland";
  }
  return "United Kingdom";
}

export function validateVisaQueryInput(input: VisaQueryInput): void {
  if (!VALID_MODES.has(input.mode)) {
    throw new RangeError(`Unsupported visa travel mode: ${String(input.mode)}`);
  }
  if (!VALID_PURPOSES.has(input.purpose)) {
    throw new RangeError(`Unsupported travel purpose: ${String(input.purpose)}`);
  }
  if (typeof input.country !== "string" || !input.country.trim()) {
    throw new RangeError("Destination, nationality, or state selection cannot be empty.");
  }
}

export function parseVisaQueryParams(params: URLSearchParams): VisaQueryParseResult {
  let hadInvalidParams = false;

  const rawMode = params.get("mode");
  let mode: VisaTravelMode = DEFAULT_VISA_QUERY.mode;
  if (rawMode !== null) {
    if (VALID_MODES.has(rawMode as VisaTravelMode)) {
      mode = rawMode as VisaTravelMode;
    } else {
      hadInvalidParams = true;
    }
  }

  const rawPurpose = params.get("purpose");
  let purpose: VisaPurpose = DEFAULT_VISA_QUERY.purpose;
  if (rawPurpose !== null) {
    if (VALID_PURPOSES.has(rawPurpose as VisaPurpose)) {
      purpose = rawPurpose as VisaPurpose;
    } else {
      hadInvalidParams = true;
    }
  }

  const modeOptions = getCountryOptionsForMode(mode);
  const rawCountry = params.get("country");
  let country = getDefaultCountryForMode(mode);
  if (rawCountry !== null) {
    const trimmed = rawCountry.trim().toLowerCase();
    const matchedOption = modeOptions.find((option) => option.toLowerCase() === trimmed);
    if (matchedOption) {
      country = matchedOption;
    } else {
      hadInvalidParams = true;
    }
  }

  return {
    input: {
      mode,
      country,
      purpose,
    },
    hadInvalidParams,
  };
}

export function serializeVisaQueryParams(input: VisaQueryInput): URLSearchParams {
  const params = new URLSearchParams();
  params.set("mode", input.mode);
  params.set("country", input.country);
  params.set("purpose", input.purpose);
  return params;
}

const ENTRY_TYPE_LABELS: Record<MeaEntryType, string> = {
  visa_free: "Visa-free entry",
  visa_on_arrival: "Visa on arrival",
  e_visa: "e-Visa",
  embassy_visa: "Embassy / consulate visa",
  unknown: "Unknown",
};

function sanitizeExternalUrl(url: string | null | undefined, fallback: string): string {
  if (!url) return fallback;
  return url.startsWith("https://") || url.startsWith("http://") ? url : fallback;
}

/**
 * Pure deterministic lookup across MEA outbound (122 destinations), MHA India e-Visa fees
 * (172 nationalities), and 5 curated official records (UK, Singapore, and 3 state ILP portals).
 * Returns null for invalid parameters or unmatched destinations/states.
 */
export function lookupVisaChecklist(
  mode: VisaTravelMode,
  country: string,
  purpose: VisaPurpose,
): VisaChecklistResult | null {
  if (!VALID_MODES.has(mode) || !VALID_PURPOSES.has(purpose)) {
    return null;
  }

  const normalized = typeof country === "string" ? country.trim().toLowerCase() : "";
  if (!normalized) {
    return null;
  }

  /* ---------------------- 1. DOMESTIC PERMITS (ILP) ---------------------- */
  if (mode === "domestic") {
    const match = CURATED_VISAS.find(
      (record) =>
        record.passport === "India (Domestic)" && record.destination.toLowerCase() === normalized,
    );
    if (!match) {
      return null;
    }

    const safarGoNotes: string[] = [
      "Dataset scope: only Nagaland, Arunachal Pradesh, and Mizoram Inner Line Permit portals are currently indexed. Other permits (such as Manipur ILP or Protected/Restricted Area Permits for foreign nationals) are outside this index and are not estimated.",
      "State ILP fee schedules and permit durations depend on live portal form selection; confirm exact charges and processing time directly on the official state portal.",
    ];
    if (purpose !== "tourism") {
      safarGoNotes.push(
        `Portal reference covers general visitor entry; verify ${purpose} permit requirements directly with the state issuing authority.`,
      );
    }

    return {
      id: match.id,
      mode,
      passport: "India (Domestic)",
      destination: match.destination,
      purpose,
      summary: match.permit_required
        ? `${match.permit_name ?? "Inner Line Permit"} required for entry`
        : "Check official state portal",
      entryTypeDisplay: match.permit_name ?? "Inner Line Permit (ILP)",
      stayLimit: match.stay_limit,
      feeDisplay: match.fee_display,
      documents: [
        ...match.documents,
        "Confirmed local stay / itinerary details if requested on portal",
        "Printed or offline digital permit copy at state check-post",
      ],
      checklistLabel: "Document checklist (saved in this browser view only)",
      officialRemarks: decodeHtmlEntities(match.notes),
      safarGoNotes,
      sourceUrl: sanitizeExternalUrl(match.source_url, MEA_VISA_FACILITY_URL),
      secondarySourceUrl: null,
      sourceLabel: match.publisher,
      checkedAt: match.fetched_at,
      status: match.status,
    };
  }

  /* ----------------------- 2. INBOUND INDIA E-VISA ----------------------- */
  if (mode === "inbound") {
    const record = INDIA_EVISA_FEES.find((item) => item.passport.toLowerCase() === normalized);
    if (!record) {
      return null;
    }

    let feeDisplay = "Unknown";
    let stayLimit = "Unknown — verify on indianvisaonline.gov.in";
    let status: VisaSourceStatus = record.status;
    let entryTypeDisplay = "India e-Visa";
    const safarGoNotes: string[] = [
      "MHA PDF data covers e-Visa fee schedules only; processing timelines, permitted ports of entry, and passport validity nuances must be confirmed on indianvisaonline.gov.in.",
    ];

    if (purpose === "tourism") {
      entryTypeDisplay = "e-Tourist Visa";
      if (!record.e_tourist) {
        feeDisplay = "Unknown";
        stayLimit = "Unknown — verify eligibility and bilateral rules on indianvisaonline.gov.in";
        status = "needs_verification";
        safarGoNotes.push(
          `The MHA e-Visa fee schedule does not list e-Tourist fee values for ${record.passport}; confirm current tourist visa eligibility directly on indianvisaonline.gov.in.`,
        );
      } else {
        const tourist = record.e_tourist;
        const formatUsd = (val: number | null): string => (val !== null ? `$${val}` : "Unknown");
        feeDisplay = `30d Apr–Jun: ${formatUsd(tourist.fee_30d_apr_jun_usd)} · 30d Jul–Mar: ${formatUsd(tourist.fee_30d_jul_mar_usd)} · 1y: ${formatUsd(tourist.fee_1y_usd)} · 5y: ${formatUsd(tourist.fee_5y_usd)}`;
        stayLimit =
          "30 days (30d e-TV); 1-year / 5-year continuous stay limits vary by nationality — verify on portal";

        if (
          tourist.fee_30d_apr_jun_usd === null ||
          tourist.fee_30d_jul_mar_usd === null ||
          tourist.fee_1y_usd === null ||
          tourist.fee_5y_usd === null
        ) {
          status = "needs_verification";
          safarGoNotes.push(
            "One or more e-Tourist fee tiers are missing in the MHA schedule and shown as Unknown.",
          );
        }
      }
    } else if (purpose === "business") {
      entryTypeDisplay = "e-Business Visa";
      if (!record.e_business_medical || record.e_business_medical.fee_business_usd === null) {
        feeDisplay = "Unknown";
        stayLimit = "Unknown — verify e-Business eligibility on indianvisaonline.gov.in";
        status = "needs_verification";
        safarGoNotes.push("No confirmed e-Business fee value found in the fetched MHA PDF.");
      } else {
        feeDisplay = `US $${record.e_business_medical.fee_business_usd} (e-Business)`;
        stayLimit = "Verify continuous stay limits on indianvisaonline.gov.in";
      }
    } else {
      entryTypeDisplay = "e-Medical Visa";
      if (
        !record.e_business_medical ||
        (record.e_business_medical.fee_medical_usd === null &&
          record.e_business_medical.fee_medical_attendant_usd === null)
      ) {
        feeDisplay = "Unknown";
        stayLimit = "Unknown — verify e-Medical eligibility on indianvisaonline.gov.in";
        status = "needs_verification";
        safarGoNotes.push("No confirmed e-Medical fee value found in the fetched MHA PDF.");
      } else {
        const med = record.e_business_medical;
        feeDisplay = `e-Medical: ${med.fee_medical_usd !== null ? `US $${med.fee_medical_usd}` : "Unknown"} · Attendant: ${med.fee_medical_attendant_usd !== null ? `US $${med.fee_medical_attendant_usd}` : "Unknown"}`;
        stayLimit =
          "Verify triple-entry stay limit and hospital letter rules on indianvisaonline.gov.in";
        if (med.fee_medical_usd === null || med.fee_medical_attendant_usd === null) {
          status = "needs_verification";
        }
      }
    }

    const purposeDocument =
      purpose === "business"
        ? "Business card / invitation letter from Indian host company"
        : purpose === "medical"
          ? "Official hospital letter from recognized Indian medical institution"
          : "Accommodation proof & return / onward flight booking";

    return {
      id: `${record.id}-${purpose}`,
      mode,
      passport: record.passport,
      destination: "India (e-Visa)",
      purpose,
      summary: `Official MHA e-Visa fee schedule for ${record.passport} passport holders`,
      entryTypeDisplay,
      stayLimit,
      feeDisplay,
      documents: [
        "Passport valid per indianvisaonline.gov.in instructions (with blank pages)",
        "Digital photograph & passport bio page scan",
        purposeDocument,
        "Travel insurance policy details (recommended / verify entry rules)",
        "Printed Electronic Travel Authorization (ETA) & payment confirmation from official portal only",
      ],
      checklistLabel: "Document checklist (saved in this browser view only)",
      officialRemarks:
        "Source is the official Ministry of Home Affairs (MHA) India e-Visa fee schedule PDF. Payment gateway bank charges may apply separately.",
      safarGoNotes,
      sourceUrl: sanitizeExternalUrl(
        purpose === "tourism" ? record.source_url : record.secondary_source_url,
        INDIA_EVISA_PORTAL_URL,
      ),
      secondarySourceUrl: INDIA_EVISA_PORTAL_URL,
      sourceLabel: record.publisher,
      checkedAt: record.fetched_at,
      status,
    };
  }

  /* ----------------------- 3. OUTBOUND (INDIA ABROAD) -------------------- */
  const curated = CURATED_VISAS.find(
    (record) => record.passport === "India" && record.destination.toLowerCase() === normalized,
  );
  if (curated) {
    const isTourism = purpose === "tourism";
    const safarGoNotes: string[] = [];

    if (!isTourism) {
      safarGoNotes.push(
        `Curated official record covers ${curated.destination} tourism entry only; ${purpose} visa categories, fees, and stay limits require verification on the destination authority portal.`,
      );
    }
    if (curated.fee_display.startsWith("Unknown")) {
      safarGoNotes.push(
        "Official fee could not be confirmed from the fetched HTML page and is shown strictly as Unknown.",
      );
    }
    if (safarGoNotes.length === 0) {
      safarGoNotes.push(
        "Curated record fetched directly from destination government guidance; verify personal eligibility and supporting financial documents before applying.",
      );
    }

    return {
      id: curated.id,
      mode,
      passport: "India (Ordinary)",
      destination: curated.destination,
      purpose,
      summary: isTourism
        ? curated.visa_required
          ? `Visa required (${curated.destination})`
          : "No advance visa listed"
        : `Tourism reference shown below; verify ${purpose} rules directly on official embassy/immigration portal`,
      entryTypeDisplay: curated.visa_required ? "Visa required" : "No advance visa listed",
      stayLimit: curated.stay_limit,
      feeDisplay: isTourism
        ? curated.fee_display
        : "Unknown (check official portal for this purpose)",
      documents: [
        ...curated.documents,
        "Travel insurance (if required for destination)",
        "Accommodation proof & return / onward ticket",
      ].slice(0, 5),
      checklistLabel: "Document checklist (saved in this browser view only)",
      officialRemarks: decodeHtmlEntities(curated.notes),
      safarGoNotes,
      sourceUrl: sanitizeExternalUrl(curated.source_url, MEA_VISA_FACILITY_URL),
      secondarySourceUrl: curated.secondary_source_url
        ? sanitizeExternalUrl(curated.secondary_source_url, MEA_VISA_FACILITY_URL)
        : MEA_VISA_FACILITY_URL,
      sourceLabel: curated.publisher,
      checkedAt: curated.fetched_at,
      status: isTourism ? curated.status : "needs_verification",
    };
  }

  const mea = MEA_OUTBOUND.find((item) => item.destination.toLowerCase() === normalized);
  if (!mea) {
    return null;
  }

  const decodedRemarks = decodeHtmlEntities(mea.remarks);
  const entryTypeLabel = ENTRY_TYPE_LABELS[mea.entry_type];
  const isNonTourism = purpose !== "tourism";

  let status: VisaSourceStatus = mea.status;
  if (isNonTourism && status === "verified_official") {
    status = "needs_verification";
  }

  const isBlankOnMea = mea.remarks.trim().toLowerCase() === "unknown";
  const safarGoNotes: string[] = [];
  if (isNonTourism) {
    safarGoNotes.push(
      `MEA outbound table summarizes general/tourism entry facilities and does not guarantee ${purpose} eligibility — verify ${purpose} requirements with the destination embassy.`,
    );
  }
  if (isBlankOnMea || mea.status === "unknown") {
    safarGoNotes.push(
      "Blank on MEA table — verify entry rules on the official destination embassy or immigration site before booking. Safar Go never infers visa-free entry from missing data.",
    );
  } else if (mea.entry_type === "unknown") {
    safarGoNotes.push(
      "Uncategorized MEA remark: MEA includes notes for this destination without a single standard entry category. Read the official MEA remarks carefully and verify with the destination authority.",
    );
  }
  if (safarGoNotes.length === 0) {
    safarGoNotes.push(
      "Official fee and passport validity minimums must be confirmed directly on the destination's embassy or immigration portal before travel.",
    );
  }

  return {
    id: mea.id,
    mode,
    passport: mea.passport,
    destination: mea.destination,
    purpose,
    summary:
      isBlankOnMea
        ? "Blank on MEA table — verify with destination embassy"
        : mea.entry_type === "unknown"
          ? "Uncategorized MEA remark — read official notes & verify with embassy"
          : `${entryTypeLabel} noted in MEA outbound facility table`,
    entryTypeDisplay:
      isBlankOnMea ? "Blank on MEA table" : mea.entry_type === "unknown" ? "See MEA remarks" : entryTypeLabel,
    stayLimit:
      mea.status === "unknown"
        ? "Unknown (confirm directly with destination immigration)"
        : "See official MEA remarks below; confirm exact permitted stay before travel",
    feeDisplay: "Unknown (check destination embassy/immigration portal)",
    documents: [
      "Valid Indian ordinary passport (check destination minimum validity rules)",
      "Visa / permit / ETA confirmation (if required by destination)",
      "Travel insurance (check destination requirement)",
      "Accommodation proof",
      "Return / onward ticket",
    ],
    checklistLabel: "General travel document checklist (saved in this browser view only)",
    officialRemarks: decodedRemarks,
    safarGoNotes,
    sourceUrl: sanitizeExternalUrl(mea.external_official_link, mea.source_url),
    secondarySourceUrl: mea.source_url,
    sourceLabel: mea.external_official_link ? "Official destination link (via MEA)" : mea.publisher,
    checkedAt: mea.fetched_at,
    status,
  };
}
