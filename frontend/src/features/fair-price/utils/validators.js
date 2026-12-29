import { isSupportedCurrency } from '../../cost-calculator/currencies';
import { PRICE_CATEGORIES } from '../constants';

const VALID_CATEGORIES = new Set(PRICE_CATEGORIES.map((c) => c.value));
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function buildReportFingerprint({ country, city, category, itemName, amountPaid, currency, observedDate }) {
  return [
    String(country || '').trim().toLowerCase(),
    String(city || '').trim().toLowerCase(),
    String(category || '').trim().toLowerCase(),
    String(itemName || '').trim().toLowerCase(),
    Number(amountPaid || 0).toFixed(2),
    String(currency || '').trim().toUpperCase(),
    String(observedDate || '').trim(),
  ].join('|');
}

export function validateCommunityReport(input = {}) {
  const errors = {};
  const country = String(input.country || '').trim();
  const city = String(input.city || '').trim();
  const category = String(input.category || '').trim();
  const itemName = String(input.itemName ?? input.item_name ?? '').trim();
  const amountPaid = input.amountPaid ?? input.amount_paid;
  const currency = String(input.currency || '').trim().toUpperCase();
  const observedDate = String(input.observedDate ?? input.observed_date ?? '').trim();
  const evidenceUrl = String(input.evidenceUrl ?? input.evidence_url ?? '').trim();
  const description = String(input.description || '').trim();

  if (country.length < 2) errors.country = 'Enter a valid destination country.';
  if (city.length < 2) errors.city = 'Enter a valid city name.';
  if (!VALID_CATEGORIES.has(category)) errors.category = 'Select a valid category.';
  if (itemName.length < 2 || itemName.length > 140) {
    errors.itemName = 'Item or service name must be between 2 and 140 characters.';
  }

  const amt = Number(amountPaid);
  if (amountPaid === '' || amountPaid === null || !Number.isFinite(amt) || amt <= 0) {
    errors.amountPaid = 'Amount paid must be greater than 0.';
  }

  if (!isSupportedCurrency(currency)) {
    errors.currency = 'Select a supported currency.';
  }

  if (!ISO_DATE_RE.test(observedDate)) {
    errors.observedDate = 'Enter a valid date (YYYY-MM-DD).';
  } else {
    const today = new Date().toISOString().slice(0, 10);
    if (observedDate > today) {
      errors.observedDate = 'Observed date cannot be in the future.';
    }
  }

  if (description.length > 1000) {
    errors.description = 'Description must be 1,000 characters or fewer.';
  }

  if (evidenceUrl) {
    try {
      const parsed = new URL(evidenceUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        errors.evidenceUrl = 'Evidence URL must use http:// or https://.';
      }
    } catch {
      errors.evidenceUrl = 'Enter a valid URL starting with https:// or http://.';
    }
  }

  return errors;
}
