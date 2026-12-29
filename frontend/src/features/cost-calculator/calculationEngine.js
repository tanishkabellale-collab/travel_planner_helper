import {
  buildRateLookup,
  convertCurrency,
  getCurrencyDecimalPlaces,
  normalizeCurrencyCode,
  roundToCurrency,
} from './currencies';
import {
  calculateNights,
  calculateTripDays,
  isValidNonNegativeNumber,
  isValidPositiveNumber,
  validateAccommodationItem,
  validateCurrencySettings,
  validateExpenseItem,
  validateTransportItem,
  validateTripConfig,
} from './validators';

/**
 * Decimal-safe scaled integer arithmetic (scale = 10,000 -> 0.0001 precision,
 * matching PostgreSQL NUMERIC(14, 4)). Prevents IEEE-754 drift such as 0.1 + 0.2.
 */
const SCALE = 10_000n;
const SCALE_NUM = 10_000;

const LOCAL_TRANSPORT_MODES = new Set(['taxi', 'public_transport', 'airport_transfer']);

function toScaled(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0n;
  return BigInt(Math.round(num * SCALE_NUM));
}

function fromScaled(scaledBigInt) {
  return Number(scaledBigInt) / SCALE_NUM;
}

function mulScaled(aScaled, bScaled) {
  const prod = aScaled * bScaled;
  const half = SCALE / 2n;
  const absProd = prod < 0n ? -prod : prod;
  const rounded = (absProd + half) / SCALE;
  return prod < 0n ? -rounded : rounded;
}

function roundScaledToCurrency(scaledBigInt, currencyCode) {
  return roundToCurrency(fromScaled(scaledBigInt), currencyCode);
}

function sumScaled(items) {
  let acc = 0n;
  for (const val of items) acc += val;
  return acc;
}

/**
 * Converts a non-negative amount in `sourceCurrency` to `targetCurrency` using
 * explicit `rates` or `manualRatesByPair`, returning `{ ok, scaled, raw, isDemo, error }`.
 */
function convertAmountScaled({
  amount,
  sourceCurrency,
  targetCurrency,
  rates,
  manualRatesByPair = {},
}) {
  const src = normalizeCurrencyCode(sourceCurrency || targetCurrency);
  const dst = normalizeCurrencyCode(targetCurrency);
  const pairKey = `${src}->${dst}`;
  const manualRate = manualRatesByPair[pairKey] ?? null;

  const res = convertCurrency({
    amount,
    fromCurrency: src,
    toCurrency: dst,
    rates,
    manualRate,
    conversionFeePct: 0,
    spreadPct: 0,
  });

  if (!res.ok) {
    return { ok: false, error: res, scaled: 0n, raw: 0, isDemo: false };
  }

  return {
    ok: true,
    scaled: toScaled(res.convertedAmount),
    raw: res.convertedAmount,
    isDemo: res.isDemo,
    rateSource: res.rateSource,
  };
}

/**
 * Computes effective traveller counts including explicit adult & child support.
 * `childCostFactor` defaults to 1.0 unless specified (e.g., 0.5 for half-price child meals/tickets).
 */
export function resolveTravellerMetrics(trip = {}) {
  const rawAdults = trip.adultsCount ?? trip.adults_count;
  const rawChildren = trip.childrenCount ?? trip.children_count;
  const rawTotal = trip.travellersTotal ?? trip.travellers_total;

  const adults = Number.isInteger(Number(rawAdults)) && Number(rawAdults) >= 0 ? Number(rawAdults) : 1;
  const children = Number.isInteger(Number(rawChildren)) && Number(rawChildren) >= 0 ? Number(rawChildren) : 0;
  const total =
    Number.isInteger(Number(rawTotal)) && Number(rawTotal) >= 1
      ? Number(rawTotal)
      : Math.max(1, adults + children);

  const rawChildFactor = trip.childCostFactor ?? trip.child_cost_factor ?? 1;
  const childCostFactor =
    Number.isFinite(Number(rawChildFactor)) && Number(rawChildFactor) >= 0 && Number(rawChildFactor) <= 1
      ? Number(rawChildFactor)
      : 1;

  const effectiveCount = adults + children * childCostFactor;

  return {
    adults,
    children,
    total,
    childCostFactor,
    effectiveCount: effectiveCount > 0 ? effectiveCount : total,
  };
}

/**
 * Calculates a single transport entry in its native currency.
 */
export function calculateTransportLine(item = {}) {
  const validationErrors = validateTransportItem(item);
  if (Object.keys(validationErrors).length > 0) {
    return { ok: false, errors: validationErrors, base: 0, taxes: 0, charges: 0, total: 0 };
  }

  const basePrice = toScaled(item.basePrice ?? item.base_price ?? 0);
  const taxes = toScaled(item.taxes ?? 0);
  const charges = toScaled(item.additionalCharges ?? item.additional_charges ?? 0);
  const passengers = Number(item.passengers ?? 1);
  const pricingScope = item.pricingScope ?? item.pricing_scope ?? 'per_person';
  const currency = normalizeCurrencyCode(item.currency);

  const multiplier = pricingScope === 'per_person' ? BigInt(passengers) : 1n;
  const baseScaled = basePrice * multiplier;
  const totalScaled = baseScaled + taxes + charges;

  const rawActual = item.actualAmount ?? item.actual_amount;
  const hasActual = rawActual !== null && rawActual !== undefined && rawActual !== '' && isValidNonNegativeNumber(rawActual);

  return {
    ok: true,
    errors: {},
    mode: item.transportMode ?? item.transport_mode,
    isLocal: LOCAL_TRANSPORT_MODES.has(item.transportMode ?? item.transport_mode),
    currency,
    base: roundScaledToCurrency(baseScaled, currency),
    taxes: roundScaledToCurrency(taxes, currency),
    charges: roundScaledToCurrency(charges, currency),
    total: roundScaledToCurrency(totalScaled, currency),
    actual: hasActual ? roundToCurrency(Number(rawActual), currency) : null,
  };
}

/**
 * Calculates a single accommodation stay in its native currency.
 */
export function calculateAccommodationLine(stay = {}, tripDates = null) {
  const validationErrors = validateAccommodationItem(stay, tripDates);
  if (Object.keys(validationErrors).length > 0) {
    return { ok: false, errors: validationErrors, nights: 0, base: 0, taxes: 0, fees: 0, total: 0 };
  }

  const nights = calculateNights(
    stay.checkInDate ?? stay.check_in_date,
    stay.checkOutDate ?? stay.check_out_date
  );
  const rooms = BigInt(Number(stay.rooms ?? 1));
  const pricePerNight = toScaled(stay.pricePerNight ?? stay.price_per_night ?? 0);
  const cleaningFee = toScaled(stay.cleaningFee ?? stay.cleaning_fee ?? 0);
  const taxes = toScaled(stay.taxes ?? 0);
  const serviceCharges = toScaled(stay.serviceCharges ?? stay.service_charges ?? 0);
  const currency = normalizeCurrencyCode(stay.currency);

  const baseScaled = pricePerNight * rooms * BigInt(nights);
  const feesScaled = cleaningFee + serviceCharges;
  const totalScaled = baseScaled + taxes + feesScaled;

  const rawActual = stay.actualAmount ?? stay.actual_amount;
  const hasActual = rawActual !== null && rawActual !== undefined && rawActual !== '' && isValidNonNegativeNumber(rawActual);

  return {
    ok: true,
    errors: {},
    nights,
    currency,
    base: roundScaledToCurrency(baseScaled, currency),
    taxes: roundScaledToCurrency(taxes, currency),
    fees: roundScaledToCurrency(feesScaled, currency),
    total: roundScaledToCurrency(totalScaled, currency),
    actual: hasActual ? roundToCurrency(Number(rawActual), currency) : null,
  };
}

/**
 * Calculates a fixed or percentage expense line item in its native currency.
 * For percentage items, `percentageBaseAmount` is the subtotal the % applies to.
 */
export function calculateExpenseLine(
  expense = {},
  {
    tripDays = 1,
    travellers = { total: 1, adults: 1, children: 0, effectiveCount: 1 },
    percentageBaseAmount = 0,
    tripDates = null,
  } = {}
) {
  const validationErrors = validateExpenseItem(expense, tripDates);
  if (Object.keys(validationErrors).length > 0) {
    return { ok: false, errors: validationErrors, base: 0, taxes: 0, fees: 0, total: 0 };
  }

  const unitScaled = toScaled(expense.unitAmount ?? expense.unit_amount ?? 0);
  const qtyScaled = toScaled(expense.quantity ?? 1);
  const taxesScaled = toScaled(expense.taxes ?? 0);
  const feesScaled = toScaled(expense.fees ?? 0);
  const chargeType = expense.chargeType ?? expense.charge_type ?? 'fixed';
  const billingCycle = expense.billingCycle ?? expense.billing_cycle ?? 'one_time';
  const pricingScope = expense.pricingScope ?? expense.pricing_scope ?? 'group';
  const currency = normalizeCurrencyCode(expense.currency);

  let baseScaled;
  if (chargeType === 'percentage') {
    const pctBaseScaled = toScaled(percentageBaseAmount);
    const pctRatioScaled = (unitScaled * SCALE) / 100_0000n; // unitScaled is already * 10_000
    baseScaled = mulScaled(pctBaseScaled, pctRatioScaled);
    baseScaled = mulScaled(baseScaled, qtyScaled);
  } else {
    baseScaled = mulScaled(unitScaled, qtyScaled);

    if (billingCycle === 'per_day') {
      baseScaled = baseScaled * BigInt(Math.max(1, tripDays));
    }

    if (pricingScope === 'per_person') {
      // Support explicit adult/child pricing when provided on the item.
      const hasSplit =
        expense.adultUnitAmount !== undefined || expense.childUnitAmount !== undefined;
      if (hasSplit && chargeType === 'fixed') {
        const adultRate = toScaled(expense.adultUnitAmount ?? expense.unitAmount ?? expense.unit_amount ?? 0);
        const childRate = toScaled(expense.childUnitAmount ?? 0);
        let splitScaled = adultRate * BigInt(travellers.adults) + childRate * BigInt(travellers.children);
        splitScaled = mulScaled(splitScaled, qtyScaled);
        if (billingCycle === 'per_day') {
          splitScaled = splitScaled * BigInt(Math.max(1, tripDays));
        }
        baseScaled = splitScaled;
      } else {
        const scopeFactorScaled = toScaled(
          expense.useAdultChildFactor ? travellers.effectiveCount : travellers.total
        );
        baseScaled = mulScaled(baseScaled, scopeFactorScaled);
      }
    }
  }

  const totalScaled = baseScaled + taxesScaled + feesScaled;
  const rawActual = expense.actualAmount ?? expense.actual_amount;
  const hasActual = rawActual !== null && rawActual !== undefined && rawActual !== '' && isValidNonNegativeNumber(rawActual);

  return {
    ok: true,
    errors: {},
    section: expense.section ?? 'other',
    category: String(expense.category || '').trim().toLowerCase(),
    currency,
    base: roundScaledToCurrency(baseScaled, currency),
    taxes: roundScaledToCurrency(taxesScaled, currency),
    fees: roundScaledToCurrency(feesScaled, currency),
    total: roundScaledToCurrency(totalScaled, currency),
    actual: hasActual ? roundToCurrency(Number(rawActual), currency) : null,
  };
}

/**
 * Full trip calculation engine.
 * Guarantees deterministic outputs, explicit currency conversion errors when rates
 * are missing, and zero double-counting across category buckets, taxes, and hidden fees.
 */
export function calculateTripCosts({
  trip = {},
  transports = [],
  accommodations = [],
  expenses = [],
  currencySettings = {},
  rates = {},
  manualRatesByPair = {},
} = {}) {
  const primaryCurrency = normalizeCurrencyCode(trip.primaryCurrency ?? trip.primary_currency ?? 'USD') || 'USD';
  const rateLookup = buildRateLookup(rates);

  const tripErrors = validateTripConfig({ ...trip, primaryCurrency });
  const settingsErrors = validateCurrencySettings({
    baseCurrency: currencySettings.baseCurrency ?? currencySettings.base_currency ?? primaryCurrency,
    targetCurrency: currencySettings.targetCurrency ?? currencySettings.target_currency ?? primaryCurrency,
    ...currencySettings,
  });

  const itemErrors = [];
  const currencyErrors = [];
  const warnings = [];

  const travellers = resolveTravellerMetrics(trip);
  const departureDate = trip.departureDate ?? trip.departure_date;
  const returnDate = trip.returnDate ?? trip.return_date;
  const tripDays = calculateTripDays(departureDate, returnDate);
  const nights = Math.max(0, tripDays - 1);
  const tripDates =
    departureDate && returnDate ? { departureDate, returnDate } : null;

  const targetBudget = isValidNonNegativeNumber(trip.targetBudget ?? trip.target_budget ?? 0)
    ? Number(trip.targetBudget ?? trip.target_budget ?? 0)
    : 0;

  let usesDemoRates = false;

  // Non-overlapping partition buckets (sum === preContingencySubtotal)
  const buckets = {
    transportation: 0n,
    localTransportation: 0n,
    accommodation: 0n,
    food: 0n,
    activities: 0n,
    shopping: 0n,
    insurance: 0n,
    other: 0n,
    hiddenFees: 0n,
    taxes: 0n,
  };

  // Inclusive category totals for reporting/comparison (includes item-level taxes/fees)
  const inclusiveByCategory = {
    transportation: 0n,
    localTransportation: 0n,
    accommodation: 0n,
    food: 0n,
    activities: 0n,
    shopping: 0n,
    insurance: 0n,
    hiddenFees: 0n,
    other: 0n,
  };

  let actualTotalScaled = 0n;
  let hasAnyActual = false;
  const convertedLineItems = [];

  function convertPart(amount, srcCurrency, contextLabel) {
    const conv = convertAmountScaled({
      amount,
      sourceCurrency: srcCurrency || primaryCurrency,
      targetCurrency: primaryCurrency,
      rates: rateLookup,
      manualRatesByPair,
    });
    if (!conv.ok) {
      currencyErrors.push({
        item: contextLabel,
        currency: srcCurrency,
        code: conv.error.error,
        message: conv.error.message,
      });
      return { ok: false, scaled: 0n };
    }
    if (conv.isDemo) usesDemoRates = true;
    return { ok: true, scaled: conv.scaled };
  }

  // 1. Transportation items
  for (let i = 0; i < transports.length; i += 1) {
    const item = transports[i];
    const line = calculateTransportLine({
      ...item,
      currency: item.currency || primaryCurrency,
    });
    if (!line.ok) {
      itemErrors.push({ type: 'transport', index: i, id: item.id, errors: line.errors });
      continue;
    }

    const label = item.provider || `Transport #${i + 1}`;
    const baseConv = convertPart(line.base, line.currency, label);
    const taxConv = convertPart(line.taxes, line.currency, label);
    const chargeConv = convertPart(line.charges, line.currency, label);
    if (!baseConv.ok || !taxConv.ok || !chargeConv.ok) continue;

    const bucketKey = line.isLocal ? 'localTransportation' : 'transportation';
    buckets[bucketKey] += baseConv.scaled;
    buckets.taxes += taxConv.scaled;
    buckets.hiddenFees += chargeConv.scaled;

    const lineTotalScaled = baseConv.scaled + taxConv.scaled + chargeConv.scaled;
    inclusiveByCategory[bucketKey] += lineTotalScaled;

    if (line.actual !== null) {
      const actConv = convertPart(line.actual, line.currency, `${label} (actual)`);
      if (actConv.ok) {
        actualTotalScaled += actConv.scaled;
        hasAnyActual = true;
      }
    }

    convertedLineItems.push({
      id: item.id || `transport-${i}`,
      title: label,
      bucket: bucketKey,
      amount: roundScaledToCurrency(lineTotalScaled, primaryCurrency),
      isEstimate: item.isEstimate ?? item.is_estimate ?? true,
    });
  }

  // 2. Accommodation items
  for (let i = 0; i < accommodations.length; i += 1) {
    const stay = accommodations[i];
    const line = calculateAccommodationLine(
      { ...stay, currency: stay.currency || primaryCurrency },
      tripDates
    );
    if (!line.ok) {
      itemErrors.push({ type: 'accommodation', index: i, id: stay.id, errors: line.errors });
      continue;
    }

    const label = stay.propertyName ?? stay.property_name ?? `Stay #${i + 1}`;
    const baseConv = convertPart(line.base, line.currency, label);
    const taxConv = convertPart(line.taxes, line.currency, label);
    const feeConv = convertPart(line.fees, line.currency, label);
    if (!baseConv.ok || !taxConv.ok || !feeConv.ok) continue;

    buckets.accommodation += baseConv.scaled;
    buckets.taxes += taxConv.scaled;
    buckets.hiddenFees += feeConv.scaled;

    const lineTotalScaled = baseConv.scaled + taxConv.scaled + feeConv.scaled;
    inclusiveByCategory.accommodation += lineTotalScaled;

    if (line.actual !== null) {
      const actConv = convertPart(line.actual, line.currency, `${label} (actual)`);
      if (actConv.ok) {
        actualTotalScaled += actConv.scaled;
        hasAnyActual = true;
      }
    }

    convertedLineItems.push({
      id: stay.id || `stay-${i}`,
      title: label,
      bucket: 'accommodation',
      amount: roundScaledToCurrency(lineTotalScaled, primaryCurrency),
      isEstimate: stay.isEstimate ?? stay.is_estimate ?? true,
    });
  }

  // 3. Fixed expenses first (so percentage-based charges can compute cleanly without circularity)
  const fixedExpenses = [];
  const percentageExpenses = [];
  const contingencyExpenses = [];

  for (let i = 0; i < expenses.length; i += 1) {
    const exp = expenses[i];
    const section = exp.section ?? 'other';
    const chargeType = exp.chargeType ?? exp.charge_type ?? 'fixed';
    if (section === 'contingency') {
      contingencyExpenses.push({ exp, index: i });
    } else if (chargeType === 'percentage') {
      percentageExpenses.push({ exp, index: i });
    } else {
      fixedExpenses.push({ exp, index: i });
    }
  }

  function resolveExpenseBucket(section, category) {
    const cat = String(category || '').trim().toLowerCase();
    if (section === 'food') return 'food';
    if (section === 'hidden') return 'hiddenFees';
    if (section === 'insurance' || cat.includes('insurance')) return 'insurance';
    if (cat === 'shopping' || cat.includes('shopping')) return 'shopping';
    if (section === 'activities') return 'activities';
    return 'other';
  }

  function processExpenseEntry({ exp, index }, percentageBaseAmount = 0) {
    const line = calculateExpenseLine(
      { ...exp, currency: exp.currency || primaryCurrency },
      { tripDays, travellers, percentageBaseAmount, tripDates }
    );
    if (!line.ok) {
      itemErrors.push({ type: 'expense', index, id: exp.id, errors: line.errors });
      return null;
    }

    const label = exp.title || `Expense #${index + 1}`;
    const baseConv = convertPart(line.base, line.currency, label);
    const taxConv = convertPart(line.taxes, line.currency, label);
    const feeConv = convertPart(line.fees, line.currency, label);
    if (!baseConv.ok || !taxConv.ok || !feeConv.ok) return null;

    if (line.actual !== null) {
      const actConv = convertPart(line.actual, line.currency, `${label} (actual)`);
      if (actConv.ok) {
        actualTotalScaled += actConv.scaled;
        hasAnyActual = true;
      }
    }

    return { line, baseConv, taxConv, feeConv, label };
  }

  for (const entry of fixedExpenses) {
    const res = processExpenseEntry(entry, 0);
    if (!res) continue;

    const bucketKey = resolveExpenseBucket(res.line.section, res.line.category);
    buckets[bucketKey] += res.baseConv.scaled;
    buckets.taxes += res.taxConv.scaled;
    buckets.hiddenFees += res.feeConv.scaled;

    const lineTotalScaled = res.baseConv.scaled + res.taxConv.scaled + res.feeConv.scaled;
    inclusiveByCategory[bucketKey] += lineTotalScaled;

    convertedLineItems.push({
      id: entry.exp.id || `expense-${entry.index}`,
      title: res.label,
      bucket: bucketKey,
      amount: roundScaledToCurrency(lineTotalScaled, primaryCurrency),
      isEstimate: entry.exp.isEstimate ?? entry.exp.is_estimate ?? true,
    });
  }

  // Base for percentage expenses (sum of fixed line items converted to primary currency)
  const fixedSubtotalScaled = sumScaled(Object.values(buckets));
  const fixedSubtotalAmount = fromScaled(fixedSubtotalScaled);

  for (const entry of percentageExpenses) {
    const res = processExpenseEntry(entry, fixedSubtotalAmount);
    if (!res) continue;

    const bucketKey = resolveExpenseBucket(res.line.section, res.line.category);
    buckets[bucketKey] += res.baseConv.scaled;
    buckets.taxes += res.taxConv.scaled;
    buckets.hiddenFees += res.feeConv.scaled;

    const lineTotalScaled = res.baseConv.scaled + res.taxConv.scaled + res.feeConv.scaled;
    inclusiveByCategory[bucketKey] += lineTotalScaled;

    convertedLineItems.push({
      id: entry.exp.id || `expense-${entry.index}`,
      title: res.label,
      bucket: bucketKey,
      amount: roundScaledToCurrency(lineTotalScaled, primaryCurrency),
      isEstimate: entry.exp.isEstimate ?? entry.exp.is_estimate ?? true,
    });
  }

  // 4. Optional FX conversion fee & spread impact from currencySettings
  const preFxSubtotalScaled = sumScaled(Object.values(buckets));
  const convFeePct = isValidPositiveNumber(currencySettings.conversionFeePct ?? currencySettings.conversion_fee_pct)
    ? Number(currencySettings.conversionFeePct ?? currencySettings.conversion_fee_pct)
    : 0;
  const spreadPct = isValidPositiveNumber(currencySettings.currencySpreadPct ?? currencySettings.currency_spread_pct)
    ? Number(currencySettings.currencySpreadPct ?? currencySettings.currency_spread_pct)
    : 0;

  let fxConversionFeesScaled = 0n;
  const applyFxToTrip =
    Boolean(currencySettings.applyFxFeesToTotal) &&
    (convFeePct > 0 || spreadPct > 0);
  if (applyFxToTrip) {
    const combinedFxPctScaled = toScaled((convFeePct + spreadPct) / 100);
    fxConversionFeesScaled = mulScaled(preFxSubtotalScaled, combinedFxPctScaled);
    buckets.hiddenFees += fxConversionFeesScaled;
    inclusiveByCategory.hiddenFees += fxConversionFeesScaled;
  }

  const preContingencySubtotalScaled = sumScaled(Object.values(buckets));

  // 5. Contingency reserve (percentage from settings + explicit contingency expense items, no double count)
  let explicitContingencyScaled = 0n;
  for (const entry of contingencyExpenses) {
    const res = processExpenseEntry(entry, fromScaled(preContingencySubtotalScaled));
    if (!res) continue;
    explicitContingencyScaled += res.baseConv.scaled + res.taxConv.scaled + res.feeConv.scaled;
  }

  const contingencyPct = isValidNonNegativeNumber(currencySettings.contingencyPct ?? currencySettings.contingency_pct ?? 0)
    ? Number(currencySettings.contingencyPct ?? currencySettings.contingency_pct ?? 0)
    : 0;
  const percentageContingencyScaled =
    contingencyPct > 0
      ? mulScaled(preContingencySubtotalScaled, toScaled(contingencyPct / 100))
      : 0n;

  const contingencyReserveScaled = explicitContingencyScaled + percentageContingencyScaled;
  const grandTotalScaled = preContingencySubtotalScaled + contingencyReserveScaled;

  // Final currency-precision rounding at output boundary
  const transportationSubtotal = roundScaledToCurrency(buckets.transportation, primaryCurrency);
  const localTransportationSubtotal = roundScaledToCurrency(buckets.localTransportation, primaryCurrency);
  const accommodationSubtotal = roundScaledToCurrency(buckets.accommodation, primaryCurrency);
  const foodSubtotal = roundScaledToCurrency(buckets.food, primaryCurrency);
  const activitiesSubtotal = roundScaledToCurrency(buckets.activities, primaryCurrency);
  const shoppingSubtotal = roundScaledToCurrency(buckets.shopping, primaryCurrency);
  const insuranceSubtotal = roundScaledToCurrency(buckets.insurance, primaryCurrency);
  const otherSubtotal = roundScaledToCurrency(buckets.other, primaryCurrency);
  const hiddenFeesSubtotal = roundScaledToCurrency(buckets.hiddenFees, primaryCurrency);
  const taxesSubtotal = roundScaledToCurrency(buckets.taxes, primaryCurrency);
  const contingencyReserve = roundScaledToCurrency(contingencyReserveScaled, primaryCurrency);
  const preContingencySubtotal = roundScaledToCurrency(preContingencySubtotalScaled, primaryCurrency);
  const grandTotal = roundScaledToCurrency(grandTotalScaled, primaryCurrency);

  const perPersonTotal = roundToCurrency(
    fromScaled(grandTotalScaled) / travellers.total,
    primaryCurrency
  );
  const dailyAverage = roundToCurrency(
    fromScaled(grandTotalScaled) / tripDays,
    primaryCurrency
  );

  const remainingBudget = roundToCurrency(targetBudget - grandTotal, primaryCurrency);
  const budgetUtilizationPct =
    targetBudget > 0 ? Math.round((grandTotal / targetBudget) * 10_000) / 100 : 0;

  // Category distribution & highest category (using non-overlapping partition)
  const categoryBreakdown = [
    { key: 'transportation', label: 'Transportation', amount: transportationSubtotal },
    { key: 'localTransportation', label: 'Local Transportation', amount: localTransportationSubtotal },
    { key: 'accommodation', label: 'Accommodation', amount: accommodationSubtotal },
    { key: 'food', label: 'Food & Daily', amount: foodSubtotal },
    { key: 'activities', label: 'Activities & Sightseeing', amount: activitiesSubtotal },
    { key: 'shopping', label: 'Shopping', amount: shoppingSubtotal },
    { key: 'insurance', label: 'Insurance', amount: insuranceSubtotal },
    { key: 'hiddenFees', label: 'Hidden Fees & Charges', amount: hiddenFeesSubtotal },
    { key: 'taxes', label: 'Taxes', amount: taxesSubtotal },
    { key: 'other', label: 'Other', amount: otherSubtotal },
    { key: 'contingency', label: 'Contingency Reserve', amount: contingencyReserve },
  ].map((cat) => ({
    ...cat,
    sharePct: grandTotal > 0 ? Math.round((cat.amount / grandTotal) * 10_000) / 100 : 0,
  }));

  const highestCategory = categoryBreakdown.reduce(
    (max, current) => (current.amount > max.amount ? current : max),
    { key: 'none', label: 'None', amount: 0, sharePct: 0 }
  );

  // Rule-based transparent budget alerts
  if (targetBudget > 0) {
    if (budgetUtilizationPct > 100) {
      warnings.push({
        level: 'danger',
        code: 'BUDGET_EXCEEDED',
        message: `Estimated total exceeds target budget (${budgetUtilizationPct.toFixed(1)}% utilized).`,
      });
    } else if (budgetUtilizationPct > 90) {
      warnings.push({
        level: 'warning',
        code: 'BUDGET_OVER_90',
        message: `Budget utilization is ${budgetUtilizationPct.toFixed(1)}% (over 90% threshold).`,
      });
    } else if (budgetUtilizationPct > 75) {
      warnings.push({
        level: 'info',
        code: 'BUDGET_OVER_75',
        message: `Budget utilization is ${budgetUtilizationPct.toFixed(1)}% (over 75% threshold).`,
      });
    }
  }

  // Outlier expense check (> 40% of grand total when at least 3 items exist)
  if (convertedLineItems.length >= 3 && grandTotal > 0) {
    for (const item of convertedLineItems) {
      if (item.amount / grandTotal > 0.4) {
        warnings.push({
          level: 'info',
          code: 'HIGH_CONCENTRATION_ITEM',
          message: `"${item.title}" represents ${Math.round((item.amount / grandTotal) * 100)}% of your total estimate.`,
        });
      }
    }
  }

  if (usesDemoRates) {
    warnings.push({
      level: 'info',
      code: 'DEMO_EXCHANGE_RATES',
      message: 'One or more conversions used seeded demonstration rates (illustrative only, not live FX).',
    });
  }

  const hasValidationErrors =
    Object.keys(tripErrors).length > 0 ||
    Object.keys(settingsErrors).length > 0 ||
    itemErrors.length > 0 ||
    currencyErrors.length > 0;

  return {
    ok: !hasValidationErrors,
    primaryCurrency,
    decimalPlaces: getCurrencyDecimalPlaces(primaryCurrency),
    tripDays,
    nights,
    travellers,
    subtotals: {
      transportation: transportationSubtotal,
      localTransportation: localTransportationSubtotal,
      accommodation: accommodationSubtotal,
      food: foodSubtotal,
      activities: activitiesSubtotal,
      shopping: shoppingSubtotal,
      insurance: insuranceSubtotal,
      other: otherSubtotal,
      hiddenFees: hiddenFeesSubtotal,
      taxes: taxesSubtotal,
      preContingencySubtotal,
      contingencyReserve,
    },
    inclusiveSubtotals: {
      transportation: roundScaledToCurrency(inclusiveByCategory.transportation, primaryCurrency),
      localTransportation: roundScaledToCurrency(inclusiveByCategory.localTransportation, primaryCurrency),
      accommodation: roundScaledToCurrency(inclusiveByCategory.accommodation, primaryCurrency),
      food: roundScaledToCurrency(inclusiveByCategory.food, primaryCurrency),
      activities: roundScaledToCurrency(inclusiveByCategory.activities, primaryCurrency),
      shopping: roundScaledToCurrency(inclusiveByCategory.shopping, primaryCurrency),
      insurance: roundScaledToCurrency(inclusiveByCategory.insurance, primaryCurrency),
      hiddenFees: roundScaledToCurrency(inclusiveByCategory.hiddenFees, primaryCurrency),
      other: roundScaledToCurrency(inclusiveByCategory.other, primaryCurrency),
    },
    fxConversionFeeTotal: roundScaledToCurrency(fxConversionFeesScaled, primaryCurrency),
    grandTotal,
    perPersonTotal,
    dailyAverage,
    targetBudget: roundToCurrency(targetBudget, primaryCurrency),
    remainingBudget,
    budgetUtilizationPct,
    actualTotal: hasAnyActual ? roundScaledToCurrency(actualTotalScaled, primaryCurrency) : null,
    highestCategory: highestCategory.amount > 0 ? highestCategory : null,
    categoryBreakdown,
    warnings,
    validation: {
      tripErrors,
      settingsErrors,
      itemErrors,
      currencyErrors,
    },
    usesDemoRates,
  };
}
