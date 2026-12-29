export function assessFairPrice(input: {
  quotedPrice: number;
  quotedCurrency?: string;
  quantity?: number;
  additionalCharges?: number;
  category?: string;
  benchmark?: Record<string, unknown> | null;
  rates?: readonly Record<string, unknown>[];
  manualRate?: number | null;
  customTolerancePct?: number | null;
}): {
  ok: boolean;
  error?: string;
  message?: string;
  assessment?: string;
  label?: string;
  effectiveTotal?: number;
  effectiveUnitPrice?: number;
  benchmarkTypical?: number | null;
  variancePct?: number | null;
  currency?: string;
};

export function estimateTransportFare(input: {
  rule: Record<string, unknown> | null;
  distanceKm: number;
  durationMinutes?: number;
  waitingMinutes?: number;
  isNight?: boolean;
  passengers?: number;
  tollsAndFees?: number;
}): {
  ok: boolean;
  error?: string;
  message?: string;
  estimatedLow?: number;
  estimatedHigh?: number;
  estimatedTypical?: number;
  totalEstimated?: number;
  currency?: string;
  breakdown?: { label: string; amount: number }[];
};
