export interface AirlineOtpMonth {
  readonly month: string;
  readonly otp_pct: number;
  readonly days: number;
}

export interface AirlineOtpSummary {
  readonly airline: string;
  readonly active_recently: boolean;
  readonly latest_month: string;
  readonly latest_otp_pct: number;
  readonly days_reported_latest: number;
  readonly overall_days: number;
  readonly mean_otp_12m: number;
  readonly trend_6m: readonly AirlineOtpMonth[];
}

export interface DgcaOtpDataset {
  readonly source_url: string;
  readonly publisher: string;
  readonly licence: string;
  readonly data_period: readonly [string, string];
  readonly fetched_at: string;
  readonly status: "verified_official";
  readonly airlines: readonly AirlineOtpSummary[];
}

/**
 * Historical DGCA India daily on-time performance (OTP) summary, aggregated under ODbL-1.0.
 * Reference estimates only — never a promise of future flight punctuality.
 */
export const DGCA_OTP_SUMMARY: DgcaOtpDataset = {
  source_url: "https://github.com/Vonter/india-aviation-traffic/blob/main/aggregated/daily.csv",
  publisher: "DGCA India (aggregated by Vonter/india-aviation-traffic)",
  licence: "ODbL-1.0",
  data_period: ["2021-07-29", "2026-09-20"],
  fetched_at: "2026-12-26T18:13:00.000Z",
  status: "verified_official",
  airlines: [
    {
      airline: "Indigo",
      active_recently: true,
      latest_month: "2026-09-01",
      latest_otp_pct: 93.9,
      days_reported_latest: 2,
      overall_days: 1266,
      mean_otp_12m: 81.78,
      trend_6m: [
        { month: "2026-03", otp_pct: 88.3, days: 31 },
        { month: "2026-04", otp_pct: 88.3, days: 29 },
        { month: "2026-05", otp_pct: 82.6, days: 31 },
        { month: "2026-06", otp_pct: 90.3, days: 30 },
        { month: "2026-07", otp_pct: 89.9, days: 27 },
        { month: "2026-09", otp_pct: 93.9, days: 2 },
      ],
    },
    {
      airline: "Akasa Air",
      active_recently: true,
      latest_month: "2026-09-01",
      latest_otp_pct: 95.44,
      days_reported_latest: 2,
      overall_days: 1123,
      mean_otp_12m: 79.37,
      trend_6m: [
        { month: "2026-03", otp_pct: 84.9, days: 31 },
        { month: "2026-04", otp_pct: 83.8, days: 29 },
        { month: "2026-05", otp_pct: 80.9, days: 31 },
        { month: "2026-06", otp_pct: 86.2, days: 30 },
        { month: "2026-07", otp_pct: 90.9, days: 27 },
        { month: "2026-09", otp_pct: 95.4, days: 2 },
      ],
    },
    {
      airline: "Air India",
      active_recently: true,
      latest_month: "2026-09-01",
      latest_otp_pct: 85.33,
      days_reported_latest: 2,
      overall_days: 1263,
      mean_otp_12m: 78.75,
      trend_6m: [
        { month: "2026-03", otp_pct: 77.4, days: 31 },
        { month: "2026-04", otp_pct: 85.6, days: 29 },
        { month: "2026-05", otp_pct: 76.8, days: 31 },
        { month: "2026-06", otp_pct: 91.9, days: 30 },
        { month: "2026-07", otp_pct: 89.5, days: 27 },
        { month: "2026-09", otp_pct: 85.3, days: 2 },
      ],
    },
    {
      airline: "Alliance Air",
      active_recently: true,
      latest_month: "2026-09-01",
      latest_otp_pct: 72.5,
      days_reported_latest: 2,
      overall_days: 761,
      mean_otp_12m: 70.82,
      trend_6m: [
        { month: "2026-03", otp_pct: 70.5, days: 31 },
        { month: "2026-04", otp_pct: 72.4, days: 29 },
        { month: "2026-05", otp_pct: 71.4, days: 31 },
        { month: "2026-06", otp_pct: 78.6, days: 30 },
        { month: "2026-07", otp_pct: 77.2, days: 27 },
        { month: "2026-09", otp_pct: 72.5, days: 2 },
      ],
    },
    {
      airline: "Spicejet",
      active_recently: true,
      latest_month: "2026-09-01",
      latest_otp_pct: 49.75,
      days_reported_latest: 2,
      overall_days: 1266,
      mean_otp_12m: 57.44,
      trend_6m: [
        { month: "2026-03", otp_pct: 53.8, days: 31 },
        { month: "2026-04", otp_pct: 48.6, days: 29 },
        { month: "2026-05", otp_pct: 46.3, days: 31 },
        { month: "2026-06", otp_pct: 50.3, days: 30 },
        { month: "2026-07", otp_pct: 50.6, days: 27 },
        { month: "2026-09", otp_pct: 49.8, days: 2 },
      ],
    },
  ],
} as const;
