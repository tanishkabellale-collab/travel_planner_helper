export type SafetySourceStatus = "verified_official" | "needs_verification" | "unknown";

export interface SafetyHelplineRecord {
  id: string;
  label: string;
  number: string;
  scope: string;
  source_url: string;
  status: SafetySourceStatus;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string | null;
}

export interface OneStopCentreRecord {
  id: string;
  name: string;
  address: string;
  phone: string;
  district: string;
  state: string;
  source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string | null;
  status: SafetySourceStatus;
  note: string;
}

export interface CrimeStatisticsMeta {
  status: SafetySourceStatus;
  dataset_url: string;
  publisher: string;
  note: string;
  rows: readonly unknown[];
  fetched_at: string | null;
}

export interface SafetyOfficialDataset {
  national_helplines: readonly SafetyHelplineRecord[];
  helplines: readonly SafetyHelplineRecord[];
  one_stop_centres: readonly OneStopCentreRecord[];
  crime_statistics: CrimeStatisticsMeta;
}

export interface TrustedContact {
  id: string;
  name: string;
  phone: string;
}
