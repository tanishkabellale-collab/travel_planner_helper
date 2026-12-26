export type PaymentSourceStatus = "verified_official" | "needs_verification" | "unknown";

export interface ReferenceRatesMeta {
  status: PaymentSourceStatus;
  currency_pairs: readonly string[];
  note: string;
  source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string | null;
}

export interface RbiLrsMeta {
  annual_limit_usd: number;
  financial_year: string;
  private_visits_note: string;
  source_url: string;
  publisher: string;
  citation: string;
  licence: string;
  published_date: string | null;
  fetched_at: string | null;
  status: PaymentSourceStatus;
}

export interface TcsMeta {
  status: PaymentSourceStatus;
  threshold_inr: number | null;
  note: string;
  source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string | null;
}

export interface BankChargeSchedule {
  id: string;
  bank: string;
  product: string;
  forex_markup_pct: number | null;
  markup_note: string;
  intl_atm_withdrawal_flat_inr: number | null;
  intl_atm_withdrawal_note: string;
  intl_atm_balance_inq_inr: number | null;
  intl_atm_balance_note: string;
  dcc_markup_pct: number | null;
  dcc_note: string;
  decline_fee_inr: number | null;
  gst_pct_note: string;
  source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string | null;
  status: PaymentSourceStatus;
}

export interface UpiGlobalMeta {
  status: PaymentSourceStatus;
  note: string;
  source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string | null;
  countries: readonly string[];
}

export interface PaymentsOfficialDataset {
  reference_rates: ReferenceRatesMeta;
  lrs: RbiLrsMeta;
  tcs: TcsMeta;
  bank_charges: readonly BankChargeSchedule[];
  upi_global: UpiGlobalMeta;
}
