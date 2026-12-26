import type { VisaPurpose, VisaQueryInput, VisaTravelMode } from "../types";

export const VISA_RULES_STALE_DAYS = 30;
export const MEA_VISA_FACILITY_URL = "https://www.mea.gov.in/vffin";
export const INDIA_EVISA_PORTAL_URL = "https://indianvisaonline.gov.in/evisa/tvoa.html";
export const INDIA_VISA_PORTAL_URL = "https://indianvisaonline.gov.in/";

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
