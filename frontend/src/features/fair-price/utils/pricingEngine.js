import {
  buildRateLookup,
  convertCurrency,
  normalizeCurrencyCode,
  roundToCurrency,
} from '../../cost-calculator/currencies';
import { ASSESSMENT_META, PRICE_CATEGORY_MAP } from '../constants';

/**
 * Decimal-safe scaled integer math (scale 10,000 -> 0.0001 precision),
 * consistent with Feature 7's financial calculation conventions.
 */
const SCALE = 10_000n;
const SCALE_NUM = 10_000;

function toScaled(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0n;
  return BigInt(Math.round(num * SCALE_NUM));
}

function fromScaled(scaled) {
  return Number(scaled) / SCALE_NUM;
}

function mulScaled(a, b) {
  const prod = a * b;
  const half = SCALE / 2n;
  const abs = prod < 0n ? -prod : prod;
  const rounded = (abs + half) / SCALE;
  return prod < 0n ? -rounded : rounded;
}

/**
 * Deterministic rule-based fair price assessment against a benchmark record.
 * Reuses Feature 7's currency conversion utility — never invents exchange rates.
 */
export function assessFairPrice({
  quotedPrice,
  quotedCurrency,
  quantity = 1,
  additionalCharges = 0,
  category,
  benchmark = null,
  rates = [],
  manualRate = null,
  customTolerancePct = null,
}) {
  const currency = normalizeCurrencyCode(quotedCurrency || benchmark?.currency || 'INR');
  const qty = Number(quantity);
  const extra = Number(additionalCharges) || 0;
  const unitQuoted = Number(quotedPrice);

  if (!Number.isFinite(unitQuoted) || unitQuoted < 0 || !Number.isFinite(qty) || qty <= 0 || extra < 0) {
    return {
      ok: false,
      error: 'INVALID_INPUT',
      message: 'Quoted price and additional charges must be non-negative and quantity must be greater than 0.',
    };
  }

  const totalQuotedScaled = toScaled(unitQuoted) * BigInt(Math.round(qty * 100)) / 100n + toScaled(extra);
  const totalQuoted = roundToCurrency(fromScaled(totalQuotedScaled), currency);

  if (!benchmark) {
    return {
      ok: true,
      assessmentKey: 'insufficient_data',
      ...ASSESSMENT_META.insufficient_data,
      quotedTotal: totalQuoted,
      currency,
      benchmark: null,
      fairMin: null,
      typicalPrice: null,
      fairMax: null,
      differenceAmount: null,
      differencePct: null,
      explanation: 'No approved benchmark matches this destination, category, and item yet. Verify local rates directly before paying.',
    };
  }

  const benchCurrency = normalizeCurrencyCode(benchmark.currency);
  const rateLookup = buildRateLookup(rates);

  function convertToQuoteCurrency(amount) {
    if (benchCurrency === currency) {
      return { ok: true, value: Number(amount), isDemoRate: false };
    }
    const res = convertCurrency({
      amount: Number(amount),
      fromCurrency: benchCurrency,
      toCurrency: currency,
      rates: rateLookup,
      manualRate,
    });
    if (!res.ok) return { ok: false, error: res.message };
    return { ok: true, value: res.convertedAmount, isDemoRate: res.isDemo };
  }

  const minConv = convertToQuoteCurrency(benchmark.min_price);
  const typConv = convertToQuoteCurrency(benchmark.typical_price);
  const maxConv = convertToQuoteCurrency(benchmark.max_price);

  if (!minConv.ok || !typConv.ok || !maxConv.ok) {
    return {
      ok: false,
      error: 'MISSING_EXCHANGE_RATE',
      message: minConv.error || `Missing exchange rate for ${benchCurrency} → ${currency}.`,
    };
  }

  const fairMinScaled = mulScaled(toScaled(minConv.value), toScaled(qty));
  const typicalScaled = mulScaled(toScaled(typConv.value), toScaled(qty));
  const fairMaxScaled = mulScaled(toScaled(maxConv.value), toScaled(qty));

  const fairMin = roundToCurrency(fromScaled(fairMinScaled), currency);
  const typicalPrice = roundToCurrency(fromScaled(typicalScaled), currency);
  const fairMax = roundToCurrency(fromScaled(fairMaxScaled), currency);

  const diffAmount = roundToCurrency(totalQuoted - typicalPrice, currency);
  const diffPct =
    typicalPrice > 0 ? Math.round(((totalQuoted - typicalPrice) / typicalPrice) * 10_000) / 100 : 0;

  const categoryTol =
    customTolerancePct !== null && Number.isFinite(Number(customTolerancePct))
      ? Number(customTolerancePct)
      : PRICE_CATEGORY_MAP[category || benchmark.category]?.tolerancePct ?? 15;

  const slightlyHighCeiling = fairMax * (1 + categoryTol / 100);
  const overpricedCeiling = fairMax * (1 + (categoryTol * 2.5) / 100);

  let assessmentKey;
  if (totalQuoted < fairMin) {
    assessmentKey = 'below_typical';
  } else if (totalQuoted <= fairMax) {
    assessmentKey = 'fair_price';
  } else if (totalQuoted <= slightlyHighCeiling) {
    assessmentKey = 'slightly_expensive';
  } else if (totalQuoted <= overpricedCeiling) {
    assessmentKey = 'potentially_overpriced';
  } else {
    assessmentKey = 'significantly_overpriced';
  }

  const meta = ASSESSMENT_META[assessmentKey];
  const pctLabel = `${diffPct > 0 ? '+' : ''}${diffPct.toFixed(1)}%`;

  return {
    ok: true,
    assessmentKey,
    label: meta.label,
    variant: meta.variant,
    quotedTotal: totalQuoted,
    currency,
    benchmark,
    fairMin,
    typicalPrice,
    fairMax,
    tolerancePct: categoryTol,
    differenceAmount: diffAmount,
    differencePct: diffPct,
    usedDemoRate: minConv.isDemoRate,
    explanation: `${meta.description} Your total quote is ${pctLabel} versus the typical reference (${typicalPrice} ${currency}), evaluated with a ${categoryTol}% category tolerance band.`,
  };
}

/**
 * Estimates local transport fare using configurable city fare rules.
 * Explicitly flags stale rules (> 180 days since verification) or demo rules.
 */
export function estimateTransportFare({
  rule,
  distanceKm,
  durationMinutes = 0,
  waitingMinutes = 0,
  isNight = false,
  passengers = 1,
  tollsAndFees = 0,
}) {
  if (!rule) {
    return {
      ok: false,
      error: 'MISSING_RULE',
      message: 'No fare rule is available for the selected city and transport type.',
    };
  }

  const dist = Number(distanceKm);
  const dur = Number(durationMinutes) || 0;
  const wait = Number(waitingMinutes) || 0;
  const pax = Number(passengers) || 1;
  const tolls = Number(tollsAndFees) || 0;

  if (!Number.isFinite(dist) || dist < 0 || dur < 0 || wait < 0 || tolls < 0 || !Number.isInteger(pax) || pax < 1) {
    return {
      ok: false,
      error: 'INVALID_INPUT',
      message: 'Enter valid non-negative distance, duration, waiting time, tolls, and passenger count (>= 1).',
    };
  }

  const currency = normalizeCurrencyCode(rule.currency || 'INR');
  const baseFareScaled = toScaled(rule.base_fare || 0);
  const baseDist = Number(rule.base_distance_km || 0);
  const extraDist = Math.max(0, dist - baseDist);

  const distanceChargeScaled = mulScaled(toScaled(extraDist), toScaled(rule.per_km_rate || 0));
  const durationChargeScaled = mulScaled(toScaled(dur), toScaled(rule.per_minute_rate || 0));
  const waitingChargeScaled = mulScaled(toScaled(wait), toScaled(rule.waiting_rate_per_min || 0));

  let meterSubtotalScaled =
    baseFareScaled + distanceChargeScaled + durationChargeScaled + waitingChargeScaled;

  const minFareScaled = toScaled(rule.minimum_fare || 0);
  const minimumApplied = meterSubtotalScaled < minFareScaled;
  if (minimumApplied) {
    meterSubtotalScaled = minFareScaled;
  }

  const nightPct = isNight ? Number(rule.night_surcharge_pct || 0) : 0;
  const nightSurchargeScaled =
    nightPct > 0 ? mulScaled(meterSubtotalScaled, toScaled(nightPct / 100)) : 0n;

  const tollsScaled = toScaled(tolls);
  const totalScaled = meterSubtotalScaled + nightSurchargeScaled + tollsScaled;

  const variancePct = Number(rule.range_variance_pct ?? 15);
  const lowScaled = mulScaled(totalScaled, toScaled(Math.max(0, 1 - variancePct / 100)));
  const highScaled = mulScaled(totalScaled, toScaled(1 + variancePct / 100));

  const total = roundToCurrency(fromScaled(totalScaled), currency);
  const perPassenger = roundToCurrency(fromScaled(totalScaled) / pax, currency);

  const verifiedDate = rule.last_verified_at ? new Date(rule.last_verified_at) : null;
  const isOutdated = verifiedDate
    ? Date.now() - verifiedDate.getTime() > 180 * 86_400_000
    : true;

  return {
    ok: true,
    currency,
    breakdown: {
      baseFare: roundToCurrency(fromScaled(baseFareScaled), currency),
      distanceCharge: roundToCurrency(fromScaled(distanceChargeScaled), currency),
      durationCharge: roundToCurrency(fromScaled(durationChargeScaled), currency),
      waitingCharge: roundToCurrency(fromScaled(waitingChargeScaled), currency),
      minimumApplied,
      nightSurchargePct: nightPct,
      nightSurcharge: roundToCurrency(fromScaled(nightSurchargeScaled), currency),
      tollsAndFees: roundToCurrency(fromScaled(tollsScaled), currency),
    },
    estimatedTotal: total,
    estimatedLow: roundToCurrency(fromScaled(lowScaled), currency),
    estimatedHigh: roundToCurrency(fromScaled(highScaled), currency),
    perPassenger,
    isOutdated,
    isDemo: Boolean(rule.is_demo || rule.source_type === 'demo'),
    assumptions: rule.assumptions || 'Estimate based on stored baseline tariff rules; not a live ride-hailing quote.',
  };
}

/**
 * Compares multiple quoted prices side-by-side (optionally against a benchmark typical price).
 */
export function compareQuotes({ quotes = [], benchmarkTypical = null, currency = 'INR' }) {
  const valid = quotes
    .map((q, idx) => ({
      id: q.id || `q-${idx}`,
      label: String(q.label || `Option ${idx + 1}`).trim(),
      amount: Number(q.amount),
      notes: q.notes || '',
    }))
    .filter((q) => Number.isFinite(q.amount) && q.amount >= 0);

  if (valid.length === 0) return { items: [], lowest: null, highest: null, spreadAmount: 0, spreadPct: 0 };

  const sorted = [...valid].sort((a, b) => a.amount - b.amount);
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];
  const spreadAmount = roundToCurrency(highest.amount - lowest.amount, currency);
  const spreadPct =
    lowest.amount > 0 ? Math.round(((highest.amount - lowest.amount) / lowest.amount) * 10_000) / 100 : 0;

  const items = valid.map((q) => {
    const vsLowestAmount = roundToCurrency(q.amount - lowest.amount, currency);
    const vsLowestPct =
      lowest.amount > 0 ? Math.round(((q.amount - lowest.amount) / lowest.amount) * 10_000) / 100 : 0;
    const vsBenchmarkAmount =
      benchmarkTypical !== null && Number.isFinite(Number(benchmarkTypical))
        ? roundToCurrency(q.amount - Number(benchmarkTypical), currency)
        : null;
    const vsBenchmarkPct =
      benchmarkTypical !== null && Number(benchmarkTypical) > 0
        ? Math.round(((q.amount - Number(benchmarkTypical)) / Number(benchmarkTypical)) * 10_000) / 100
        : null;

    return {
      ...q,
      amount: roundToCurrency(q.amount, currency),
      isLowest: q.id === lowest.id,
      vsLowestAmount,
      vsLowestPct,
      vsBenchmarkAmount,
      vsBenchmarkPct,
    };
  });

  return { items, lowest, highest, spreadAmount, spreadPct };
}

export function filterBenchmarks(benchmarks = [], { search = '', country = '', city = '', category = '', sortBy = 'updated_desc' } = {}) {
  const q = search.trim().toLowerCase();
  const filtered = benchmarks.filter((b) => {
    if (country && b.country !== country) return false;
    if (city && b.city !== city) return false;
    if (category && b.category !== category) return false;
    if (q) {
      return [b.item_name, b.city, b.country, b.category, b.notes, b.source_name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    }
    return true;
  });

  const sorted = [...filtered];
  if (sortBy === 'price_asc') {
    sorted.sort((a, b) => Number(a.typical_price) - Number(b.typical_price));
  } else if (sortBy === 'price_desc') {
    sorted.sort((a, b) => Number(b.typical_price) - Number(a.typical_price));
  } else if (sortBy === 'city_asc') {
    sorted.sort((a, b) => String(a.city).localeCompare(String(b.city)));
  } else {
    sorted.sort((a, b) => new Date(b.last_verified_at || 0) - new Date(a.last_verified_at || 0));
  }
  return sorted;
}

export function filterScamGuides(scams = [], { search = '', destination = '', category = '', riskLevel = '' } = {}) {
  const q = search.trim().toLowerCase();
  return scams.filter((s) => {
    if (destination && s.country !== destination && s.city !== destination) return false;
    if (category && s.category !== category) return false;
    if (riskLevel && s.risk_level !== riskLevel) return false;
    if (q) {
      return [s.title, s.summary, s.how_it_works, s.city, s.country, s.category]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    }
    return true;
  });
}
