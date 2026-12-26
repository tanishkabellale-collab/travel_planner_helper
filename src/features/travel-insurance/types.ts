export type InsuranceSourceStatus = "verified_official" | "needs_verification" | "unknown";

export interface InsuranceRegulatorMeta {
  irdai_url: string;
  irdai_note: string;
  bima_bharosa_url: string;
  bima_bharosa_note: string;
  fetched_at: string | null;
  status: InsuranceSourceStatus;
}

export interface InsurancePolicyRecord {
  id: string;
  insurer: string;
  product: string;
  uin: string;
  irdai_reg_no: string | null;
  document_type: string;
  pre_existing_lookback: string;
  free_look_period: string;
  covered_highlights: readonly string[];
  key_exclusions: readonly string[];
  grievance_and_claims: string;
  source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string | null;
  status: InsuranceSourceStatus;
}

export interface SupplementaryFaqMeta {
  insurer: string;
  document_type: string;
  note: string;
  source_url: string;
  fetched_at: string | null;
  status: InsuranceSourceStatus;
}

export interface InsuranceOfficialDataset {
  regulator: InsuranceRegulatorMeta;
  policies: readonly InsurancePolicyRecord[];
  supplementary_faq: SupplementaryFaqMeta;
}
