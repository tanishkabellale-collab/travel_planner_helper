/**
 * Supported currencies and explicit exchange-rate conversion utilities for Feature 7.
 *
 * IMPORTANT:
 * - No hardcoded live exchange rates exist in this module.
 * - All currency conversions require an explicitly supplied rate map (e.g., from
 *   Supabase `public.currency_rates` or manual user entry).
 * - Seeded rates must remain clearly labelled as demonstration rates.
 */

export const SUPPORTED_CURRENCIES = Object.freeze([
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', decimalPlaces: 2 },
  { code: 'USD', name: 'US Dollar', symbol: '$', decimalPlaces: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', decimalPlaces: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', decimalPlaces: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', decimalPlaces: 0 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED', decimalPlaces: 2 },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', decimalPlaces: 2 },
  { code: 'THB', name: 'Thai Baht', symbol: '฿', decimalPlaces: 2 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', decimalPlaces: 2 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', decimalPlaces: 2 },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', decimalPlaces: 2 },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM', decimalPlaces: 2 },
  { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp', decimalPlaces: 2 },
  { code: 'NPR', name: 'Nepalese Rupee', symbol: 'Rs', decimalPlaces: 2 },
  { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'LKR', decimalPlaces: 2 },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', decimalPlaces: 2 },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩', decimalPlaces: 0 },
  { code: 'VND', name: 'Vietnamese Dong', symbol: '₫', decimalPlaces: 0 },
  { code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳', decimalPlaces: 2 },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR', decimalPlaces: 2 },
]);

export const CURRENCY_MAP = Object.freeze(
  Object.fromEntries(SUPPORTED_CURRENCIES.map((c) => [c.code, c]))
);

export const RATE_SOURCE_META = Object.freeze({
  seeded_demo: {
    label: 'DEMO RATE (illustrative only — not a live FX feed)',
    isDemo: true,
  },
  admin_maintained: {
    label: 'Supabase-maintained reference rate (not a live bank quote)',
    isDemo: false,
  },
  manual: {
    label: 'Manual user-entered rate',
    isDemo: false,
  },
});

export function normalizeCurrencyCode(code) {
  return String(code || '').trim().toUpperCase();
}

export function isSupportedCurrency(code) {
  return Boolean(CURRENCY_MAP[normalizeCurrencyCode(code)]);
}

export function getCurrencyMeta(code) {
  return CURRENCY_MAP[normalizeCurrencyCode(code)] || null;
}

export function getCurrencyDecimalPlaces(code) {
  return getCurrencyMeta(code)?.decimalPlaces ?? 2;
}

/**
 * Normalizes rows from Supabase `currency_rates` or plain maps into a uniform lookup.
 * Each entry preserves `rateToUsd`, `rateSource`, `isDemo`, and `lastUpdatedAt`.
 */
export function buildRateLookup(ratesInput) {
  if (!ratesInput) return {};

  const lookup = {};
  const entries = Array.isArray(ratesInput)
    ? ratesInput
    : Object.entries(ratesInput).map(([code, value]) =>
        typeof value === 'number' ? { code, rate_to_usd: value, rate_source: 'manual' } : { code, ...value }
      );

  for (const row of entries) {
    const code = normalizeCurrencyCode(row.code);
    if (!code) continue;
    const rawRate = row.rateToUsd ?? row.rate_to_usd;
    const numericRate = Number(rawRate);
    if (!Number.isFinite(numericRate) || numericRate <= 0) continue;

    const rateSource = row.rateSource || row.rate_source || 'manual';
    lookup[code] = {
      code,
      rateToUsd: numericRate,
      defaultSpreadPct: Number(row.defaultSpreadPct ?? row.default_spread_pct ?? 0) || 0,
      rateSource,
      isDemo: Boolean(row.isDemo ?? row.is_demo ?? rateSource === 'seeded_demo'),
      lastUpdatedAt: row.lastUpdatedAt || row.last_updated_at || null,
    };
  }

  return lookup;
}

/**
 * Half-up rounding to a currency's decimal precision without binary float drift.
 */
export function roundToCurrency(value, currencyCode = 'USD') {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  const decimals = getCurrencyDecimalPlaces(currencyCode);
  const factor = 10 ** decimals;
  // Add small epsilon only along the sign to correct IEEE-754 representation of exact halves.
  const sign = num < 0 ? -1 : 1;
  const absScaled = Math.round(Math.abs(num) * factor + 1e-10);
  const rounded = (sign * absScaled) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Resolves an effective direct exchange rate between `fromCurrency` and `toCurrency`
 * strictly from explicit inputs (never from hardcoded live rates).
 */
export function resolveExchangeRate({
  fromCurrency,
  toCurrency,
  rates = {},
  manualRate = null,
}) {
  const from = normalizeCurrencyCode(fromCurrency);
  const to = normalizeCurrencyCode(toCurrency);

  if (!isSupportedCurrency(from)) {
    return {
      ok: false,
      error: 'UNSUPPORTED_CURRENCY',
      message: `Unsupported source currency: ${from || 'empty'}.`,
    };
  }
  if (!isSupportedCurrency(to)) {
    return {
      ok: false,
      error: 'UNSUPPORTED_CURRENCY',
      message: `Unsupported target currency: ${to || 'empty'}.`,
    };
  }

  if (from === to) {
    return {
      ok: true,
      fromCurrency: from,
      toCurrency: to,
      rate: 1,
      rateSource: 'identity',
      rateSourceLabel: 'Same currency (1:1)',
      isDemo: false,
      lastUpdatedAt: null,
    };
  }

  if (manualRate !== null && manualRate !== undefined && manualRate !== '') {
    const numericManual = Number(manualRate);
    if (!Number.isFinite(numericManual) || numericManual <= 0) {
      return {
        ok: false,
        error: 'INVALID_EXCHANGE_RATE',
        message: `Manual exchange rate from ${from} to ${to} must be a positive number.`,
      };
    }
    return {
      ok: true,
      fromCurrency: from,
      toCurrency: to,
      rate: numericManual,
      rateSource: 'manual',
      rateSourceLabel: RATE_SOURCE_META.manual.label,
      isDemo: false,
      lastUpdatedAt: null,
    };
  }

  const lookup = buildRateLookup(rates);
  const fromEntry = lookup[from];
  const toEntry = lookup[to];

  if (!fromEntry || !toEntry) {
    const missing = [!fromEntry ? from : null, !toEntry ? to : null].filter(Boolean).join(', ');
    return {
      ok: false,
      error: 'MISSING_EXCHANGE_RATE',
      message: `Exchange rate unavailable for ${missing}. Enter a manual rate or load Supabase currency_rates.`,
    };
  }

  const crossRate = fromEntry.rateToUsd / toEntry.rateToUsd;
  const isDemo = fromEntry.isDemo || toEntry.isDemo;
  const rateSource = isDemo ? 'seeded_demo' : fromEntry.rateSource;

  return {
    ok: true,
    fromCurrency: from,
    toCurrency: to,
    rate: crossRate,
    rateSource,
    rateSourceLabel: (RATE_SOURCE_META[rateSource] || RATE_SOURCE_META.manual).label,
    isDemo,
    lastUpdatedAt: fromEntry.lastUpdatedAt || toEntry.lastUpdatedAt || null,
  };
}

/**
 * Converts a monetary amount between currencies with optional conversion fee % and spread %.
 */
export function convertCurrency({
  amount,
  fromCurrency,
  toCurrency,
  rates = {},
  manualRate = null,
  conversionFeePct = 0,
  spreadPct = 0,
  applyFeesOnSameCurrency = false,
}) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount < 0) {
    return {
      ok: false,
      error: 'INVALID_AMOUNT',
      message: 'Conversion amount must be a non-negative finite number.',
    };
  }

  const feePct = Number(conversionFeePct);
  const spread = Number(spreadPct);
  if (!Number.isFinite(feePct) || feePct < 0 || feePct > 100) {
    return {
      ok: false,
      error: 'INVALID_FEE_PCT',
      message: 'Conversion fee percentage must be between 0 and 100.',
    };
  }
  if (!Number.isFinite(spread) || spread < 0 || spread > 100) {
    return {
      ok: false,
      error: 'INVALID_SPREAD_PCT',
      message: 'Currency spread percentage must be between 0 and 100.',
    };
  }

  const rateResult = resolveExchangeRate({
    fromCurrency,
    toCurrency,
    rates,
    manualRate,
  });

  if (!rateResult.ok) {
    return rateResult;
  }

  const rawConverted = numericAmount * rateResult.rate;
  const convertedAmount = roundToCurrency(rawConverted, rateResult.toCurrency);
  const shouldApplyFxFees = rateResult.fromCurrency !== rateResult.toCurrency || applyFeesOnSameCurrency;

  const conversionFeeAmount = shouldApplyFxFees
    ? roundToCurrency((rawConverted * feePct) / 100, rateResult.toCurrency)
    : 0;
  const spreadCostAmount = shouldApplyFxFees
    ? roundToCurrency((rawConverted * spread) / 100, rateResult.toCurrency)
    : 0;
  const totalWithFees = roundToCurrency(
    convertedAmount + conversionFeeAmount + spreadCostAmount,
    rateResult.toCurrency
  );

  return {
    ok: true,
    ...rateResult,
    originalAmount: roundToCurrency(numericAmount, rateResult.fromCurrency),
    convertedAmount,
    conversionFeeAmount,
    spreadCostAmount,
    totalWithFees,
  };
}

export function formatCurrency(amount, currencyCode = 'USD') {
  const code = normalizeCurrencyCode(currencyCode) || 'USD';
  const meta = getCurrencyMeta(code);
  const decimals = meta?.decimalPlaces ?? 2;
  const rounded = roundToCurrency(amount, code);

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(rounded);
  } catch {
    const symbol = meta?.symbol || code;
    return `${symbol} ${rounded.toFixed(decimals)}`;
  }
}
