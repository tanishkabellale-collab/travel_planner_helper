import { isSupportedCurrency, normalizeCurrencyCode } from './currencies';

function validateRequired(value, label = 'This field') {
  if (value === null || value === undefined || String(value).trim() === '') {
    return `${label} is required.`;
  }
  return '';
}

export const TRAVEL_STYLES = Object.freeze(['budget', 'standard', 'premium', 'luxury']);
export const TRANSPORT_MODES = Object.freeze([
  'flight',
  'train',
  'bus',
  'taxi',
  'rental',
  'public_transport',
  'airport_transfer',
]);
export const EXPENSE_SECTIONS = Object.freeze([
  'food',
  'activities',
  'hidden',
  'insurance',
  'contingency',
  'other',
]);

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses an ISO date string (`YYYY-MM-DD`) into UTC midnight timestamp (ms).
 * Returns null if invalid or non-existent calendar date (e.g., 2026-02-30).
 */
export function parseIsoDateUtc(value) {
  const str = String(value || '').trim();
  if (!ISO_DATE_REGEX.test(str)) return null;
  const [year, month, day] = str.split('-').map(Number);
  const ts = Date.UTC(year, month - 1, day);
  const check = new Date(ts);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ts;
}

export function calculateNights(checkInDate, checkOutDate) {
  const start = parseIsoDateUtc(checkInDate);
  const end = parseIsoDateUtc(checkOutDate);
  if (start === null || end === null || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}

export function calculateTripDays(departureDate, returnDate) {
  const start = parseIsoDateUtc(departureDate);
  const end = parseIsoDateUtc(returnDate);
  if (start === null || end === null || end < start) return 1;
  return Math.round((end - start) / 86_400_000) + 1;
}

export function isValidNonNegativeNumber(value) {
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') {
    return false;
  }
  const num = Number(value);
  return Number.isFinite(num) && num >= 0;
}

export function isValidPositiveNumber(value) {
  if (!isValidNonNegativeNumber(value)) return false;
  return Number(value) > 0;
}

export function validateTripConfig(trip = {}) {
  const errors = {};
  const tripName = trip.tripName ?? trip.trip_name ?? '';
  const destinationCountry = trip.destinationCountry ?? trip.destination_country ?? '';
  const departureDate = trip.departureDate ?? trip.departure_date ?? '';
  const returnDate = trip.returnDate ?? trip.return_date ?? '';
  const primaryCurrency = trip.primaryCurrency ?? trip.primary_currency ?? '';
  const targetBudget = trip.targetBudget ?? trip.target_budget ?? 0;
  const travelStyle = trip.travelStyle ?? trip.travel_style ?? 'standard';

  const adults = Number(trip.adultsCount ?? trip.adults_count ?? 1);
  const children = Number(trip.childrenCount ?? trip.children_count ?? 0);
  const total = Number(trip.travellersTotal ?? trip.travellers_total ?? adults + children);

  const nameReq = validateRequired(tripName, 'Trip name');
  if (nameReq) {
    errors.tripName = nameReq;
  } else if (tripName.trim().length < 2 || tripName.trim().length > 120) {
    errors.tripName = 'Trip name must be between 2 and 120 characters.';
  }

  const countryReq = validateRequired(destinationCountry, 'Destination country');
  if (countryReq) {
    errors.destinationCountry = countryReq;
  } else if (destinationCountry.trim().length < 2) {
    errors.destinationCountry = 'Destination country must be at least 2 characters.';
  }

  const depTs = parseIsoDateUtc(departureDate);
  const retTs = parseIsoDateUtc(returnDate);
  if (depTs === null) {
    errors.departureDate = 'Enter a valid departure date (YYYY-MM-DD).';
  }
  if (retTs === null) {
    errors.returnDate = 'Enter a valid return date (YYYY-MM-DD).';
  }
  if (depTs !== null && retTs !== null && retTs < depTs) {
    errors.returnDate = 'Return date must be on or after departure date.';
  }

  if (!Number.isInteger(adults) || adults < 1 || adults > 100) {
    errors.adultsCount = 'Adults count must be a whole number between 1 and 100.';
  }
  if (!Number.isInteger(children) || children < 0 || children > 100) {
    errors.childrenCount = 'Children count must be a whole number between 0 and 100.';
  }
  if (!Number.isInteger(total) || total < 1 || total > 100) {
    errors.travellersTotal = 'Total travellers must be between 1 and 100.';
  } else if (Number.isInteger(adults) && Number.isInteger(children) && adults + children !== total) {
    errors.travellersTotal = 'Adults plus children must equal total travellers.';
  }

  if (!isSupportedCurrency(primaryCurrency)) {
    errors.primaryCurrency = 'Select a supported primary currency.';
  }

  if (!isValidNonNegativeNumber(targetBudget)) {
    errors.targetBudget = 'Target budget must be 0 or greater.';
  }

  if (!TRAVEL_STYLES.includes(travelStyle)) {
    errors.travelStyle = 'Select a valid travel style.';
  }

  return errors;
}

export function validateTransportItem(item = {}) {
  const errors = {};
  const mode = item.transportMode ?? item.transport_mode ?? '';
  const provider = item.provider ?? '';
  const basePrice = item.basePrice ?? item.base_price ?? 0;
  const taxes = item.taxes ?? 0;
  const additionalCharges = item.additionalCharges ?? item.additional_charges ?? 0;
  const passengers = Number(item.passengers ?? 1);
  const pricingScope = item.pricingScope ?? item.pricing_scope ?? 'per_person';
  const currency = item.currency ?? '';
  const actualAmount = item.actualAmount ?? item.actual_amount;

  if (!TRANSPORT_MODES.includes(mode)) {
    errors.transportMode = 'Select a valid transportation mode.';
  }
  if (!String(provider).trim()) {
    errors.provider = 'Provider or description is required.';
  }
  if (!isValidNonNegativeNumber(basePrice)) {
    errors.basePrice = 'Base price cannot be negative or invalid.';
  }
  if (!isValidNonNegativeNumber(taxes)) {
    errors.taxes = 'Taxes cannot be negative or invalid.';
  }
  if (!isValidNonNegativeNumber(additionalCharges)) {
    errors.additionalCharges = 'Additional charges cannot be negative or invalid.';
  }
  if (!Number.isInteger(passengers) || passengers < 1 || passengers > 100) {
    errors.passengers = 'Passengers must be a whole number between 1 and 100.';
  }
  if (!['per_person', 'group'].includes(pricingScope)) {
    errors.pricingScope = 'Pricing scope must be per_person or group.';
  }
  if (!isSupportedCurrency(currency)) {
    errors.currency = 'Select a supported currency.';
  }
  if (actualAmount !== null && actualAmount !== undefined && actualAmount !== '') {
    if (!isValidNonNegativeNumber(actualAmount)) {
      errors.actualAmount = 'Actual amount cannot be negative.';
    }
  }

  return errors;
}

export function validateAccommodationItem(stay = {}, tripDates = null) {
  const errors = {};
  const propertyName = stay.propertyName ?? stay.property_name ?? '';
  const checkInDate = stay.checkInDate ?? stay.check_in_date ?? '';
  const checkOutDate = stay.checkOutDate ?? stay.check_out_date ?? '';
  const rooms = Number(stay.rooms ?? 1);
  const pricePerNight = stay.pricePerNight ?? stay.price_per_night ?? 0;
  const cleaningFee = stay.cleaningFee ?? stay.cleaning_fee ?? 0;
  const taxes = stay.taxes ?? 0;
  const serviceCharges = stay.serviceCharges ?? stay.service_charges ?? 0;
  const currency = stay.currency ?? '';
  const actualAmount = stay.actualAmount ?? stay.actual_amount;

  if (!String(propertyName).trim()) {
    errors.propertyName = 'Property name is required.';
  }

  const inTs = parseIsoDateUtc(checkInDate);
  const outTs = parseIsoDateUtc(checkOutDate);
  if (inTs === null) {
    errors.checkInDate = 'Enter a valid check-in date (YYYY-MM-DD).';
  }
  if (outTs === null) {
    errors.checkOutDate = 'Enter a valid check-out date (YYYY-MM-DD).';
  }
  if (inTs !== null && outTs !== null && outTs <= inTs) {
    errors.checkOutDate = 'Check-out date must be after check-in date.';
  }

  if (tripDates && inTs !== null && outTs !== null) {
    const depTs = parseIsoDateUtc(tripDates.departureDate ?? tripDates.departure_date);
    const retTs = parseIsoDateUtc(tripDates.returnDate ?? tripDates.return_date);
    if (depTs !== null && inTs < depTs) {
      errors.checkInDate = 'Check-in date cannot be before trip departure date.';
    }
    if (retTs !== null && outTs > retTs) {
      errors.checkOutDate = 'Check-out date cannot be after trip return date.';
    }
  }

  if (!Number.isInteger(rooms) || rooms < 1 || rooms > 50) {
    errors.rooms = 'Rooms must be a whole number between 1 and 50.';
  }
  if (!isValidNonNegativeNumber(pricePerNight)) {
    errors.pricePerNight = 'Price per night cannot be negative or invalid.';
  }
  if (!isValidNonNegativeNumber(cleaningFee)) {
    errors.cleaningFee = 'Cleaning fee cannot be negative or invalid.';
  }
  if (!isValidNonNegativeNumber(taxes)) {
    errors.taxes = 'Taxes cannot be negative or invalid.';
  }
  if (!isValidNonNegativeNumber(serviceCharges)) {
    errors.serviceCharges = 'Service charges cannot be negative or invalid.';
  }
  if (!isSupportedCurrency(currency)) {
    errors.currency = 'Select a supported currency.';
  }
  if (actualAmount !== null && actualAmount !== undefined && actualAmount !== '') {
    if (!isValidNonNegativeNumber(actualAmount)) {
      errors.actualAmount = 'Actual amount cannot be negative.';
    }
  }

  return errors;
}

export function validateExpenseItem(expense = {}, tripDates = null) {
  const errors = {};
  const section = expense.section ?? 'other';
  const category = expense.category ?? '';
  const title = expense.title ?? '';
  const unitAmount = expense.unitAmount ?? expense.unit_amount ?? 0;
  const quantity = expense.quantity ?? 1;
  const chargeType = expense.chargeType ?? expense.charge_type ?? 'fixed';
  const billingCycle = expense.billingCycle ?? expense.billing_cycle ?? 'one_time';
  const pricingScope = expense.pricingScope ?? expense.pricing_scope ?? 'group';
  const taxes = expense.taxes ?? 0;
  const fees = expense.fees ?? 0;
  const currency = expense.currency ?? '';
  const expenseDate = expense.expenseDate ?? expense.expense_date;
  const actualAmount = expense.actualAmount ?? expense.actual_amount;

  if (!EXPENSE_SECTIONS.includes(section)) {
    errors.section = 'Select a valid expense section.';
  }
  if (String(category).trim().length < 2) {
    errors.category = 'Category must be at least 2 characters.';
  }
  if (!String(title).trim()) {
    errors.title = 'Expense title is required.';
  }
  if (!['fixed', 'percentage'].includes(chargeType)) {
    errors.chargeType = 'Charge type must be fixed or percentage.';
  }
  if (!['one_time', 'per_day'].includes(billingCycle)) {
    errors.billingCycle = 'Billing cycle must be one_time or per_day.';
  }
  if (!['per_person', 'group'].includes(pricingScope)) {
    errors.pricingScope = 'Pricing scope must be per_person or group.';
  }

  if (!isValidNonNegativeNumber(unitAmount)) {
    errors.unitAmount = 'Amount cannot be negative or invalid.';
  } else if (chargeType === 'percentage' && Number(unitAmount) > 100) {
    errors.unitAmount = 'Percentage charge cannot exceed 100%.';
  }

  if (!isValidPositiveNumber(quantity)) {
    errors.quantity = 'Quantity must be greater than 0.';
  }
  if (!isValidNonNegativeNumber(taxes)) {
    errors.taxes = 'Taxes cannot be negative or invalid.';
  }
  if (!isValidNonNegativeNumber(fees)) {
    errors.fees = 'Fees cannot be negative or invalid.';
  }
  if (!isSupportedCurrency(currency)) {
    errors.currency = 'Select a supported currency.';
  }

  if (expenseDate) {
    const expTs = parseIsoDateUtc(expenseDate);
    if (expTs === null) {
      errors.expenseDate = 'Expense date must be YYYY-MM-DD.';
    } else if (tripDates) {
      const depTs = parseIsoDateUtc(tripDates.departureDate ?? tripDates.departure_date);
      const retTs = parseIsoDateUtc(tripDates.returnDate ?? tripDates.return_date);
      if ((depTs !== null && expTs < depTs) || (retTs !== null && expTs > retTs)) {
        errors.expenseDate = 'Expense date must fall within the trip dates.';
      }
    }
  }

  if (actualAmount !== null && actualAmount !== undefined && actualAmount !== '') {
    if (!isValidNonNegativeNumber(actualAmount)) {
      errors.actualAmount = 'Actual amount cannot be negative.';
    }
  }

  return errors;
}

export function validateCurrencySettings(settings = {}) {
  const errors = {};
  const baseCurrency = normalizeCurrencyCode(settings.baseCurrency ?? settings.base_currency);
  const targetCurrency = normalizeCurrencyCode(settings.targetCurrency ?? settings.target_currency);
  const exchangeRate = settings.exchangeRate ?? settings.exchange_rate;
  const conversionFeePct = settings.conversionFeePct ?? settings.conversion_fee_pct ?? 0;
  const currencySpreadPct = settings.currencySpreadPct ?? settings.currency_spread_pct ?? 0;
  const contingencyPct = settings.contingencyPct ?? settings.contingency_pct ?? 0;

  if (!isSupportedCurrency(baseCurrency)) {
    errors.baseCurrency = 'Select a supported base currency.';
  }
  if (!isSupportedCurrency(targetCurrency)) {
    errors.targetCurrency = 'Select a supported target currency.';
  }
  if (exchangeRate !== null && exchangeRate !== undefined && exchangeRate !== '') {
    if (!isValidPositiveNumber(exchangeRate)) {
      errors.exchangeRate = 'Exchange rate must be greater than 0.';
    }
  }
  if (!isValidNonNegativeNumber(conversionFeePct) || Number(conversionFeePct) > 100) {
    errors.conversionFeePct = 'Conversion fee percentage must be between 0 and 100.';
  }
  if (!isValidNonNegativeNumber(currencySpreadPct) || Number(currencySpreadPct) > 100) {
    errors.currencySpreadPct = 'Currency spread percentage must be between 0 and 100.';
  }
  if (!isValidNonNegativeNumber(contingencyPct) || Number(contingencyPct) > 100) {
    errors.contingencyPct = 'Contingency percentage must be between 0 and 100.';
  }

  return errors;
}
