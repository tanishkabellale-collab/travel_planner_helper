export type VisaTravelMode = "outbound" | "inbound" | "domestic";

export type VisaPurpose = "tourism" | "business" | "medical";

export type VisaSourceStatus = "verified_official" | "needs_verification" | "unknown";

export type MeaEntryType = "visa_free" | "visa_on_arrival" | "e_visa" | "embassy_visa" | "unknown";

export interface MeaOutboundRecord {
  id: string;
  sr_no: number;
  passport: string;
  destination: string;
  entry_type: MeaEntryType;
  remarks: string;
  external_official_link: string | null;
  source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string;
  status: VisaSourceStatus;
}

export interface IndiaEvisaTouristFees {
  fee_30d_apr_jun_usd: number | null;
  fee_30d_jul_mar_usd: number | null;
  fee_1y_usd: number | null;
  fee_5y_usd: number | null;
}

export interface IndiaEvisaBusinessMedicalFees {
  fee_business_usd: number | null;
  fee_medical_usd: number | null;
  fee_medical_attendant_usd: number | null;
}

export interface IndiaEvisaRecord {
  id: string;
  passport: string;
  destination: string;
  e_tourist: IndiaEvisaTouristFees | null;
  e_business_medical: IndiaEvisaBusinessMedicalFees | null;
  source_url: string;
  secondary_source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string;
  status: VisaSourceStatus;
}

export interface CuratedVisaRecord {
  id: string;
  passport: string;
  destination: string;
  purpose: string;
  visa_required: boolean;
  permit_required?: boolean;
  permit_name?: string;
  stay_limit: string;
  fee_display: string;
  fee_amount?: number | null;
  fee_currency?: string;
  earliest_apply?: string;
  documents: string[];
  notes: string;
  source_url: string;
  secondary_source_url?: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string;
  status: VisaSourceStatus;
}

export interface VisaQueryInput {
  mode: VisaTravelMode;
  country: string;
  purpose: VisaPurpose;
}

export interface VisaChecklistResult {
  id: string;
  mode: VisaTravelMode;
  passport: string;
  destination: string;
  purpose: VisaPurpose;
  summary: string;
  entryTypeDisplay: string;
  stayLimit: string;
  feeDisplay: string;
  documents: readonly string[];
  checklistLabel: string;
  officialRemarks: string;
  safarGoNotes: readonly string[];
  sourceUrl: string;
  secondarySourceUrl: string | null;
  sourceLabel: string;
  checkedAt: string | null;
  status: VisaSourceStatus;
}

export interface VisaQueryParseResult {
  input: VisaQueryInput;
  hadInvalidParams: boolean;
}
