import { fetchCurrencyRates } from '../../cost-calculator/services/costCalculatorService';
import {
  ValidationError,
  supabaseRestRequest,
} from '../../cost-calculator/services/supabaseRest';
import { buildReportFingerprint, validateCommunityReport } from '../utils/validators';

export { fetchCurrencyRates };

export async function fetchFairPriceBenchmarks({
  country = '',
  city = '',
  category = '',
  limit = 200,
  signal,
  runtimeConfig,
} = {}) {
  const query = [
    ['select', '*'],
    ['is_approved', 'eq.true'],
    ['order', 'last_verified_at.desc,city.asc'],
    ['limit', String(Math.min(Math.max(1, Number(limit) || 200), 500))],
  ];
  if (country) query.push(['country', `eq.${country}`]);
  if (city) query.push(['city', `eq.${city}`]);
  if (category) query.push(['category', `eq.${category}`]);

  const rows = await supabaseRestRequest('fair_price_benchmarks', {
    method: 'GET',
    query,
    requireAuth: false,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function fetchTransportFareRules({
  city = '',
  transportType = '',
  signal,
  runtimeConfig,
} = {}) {
  const query = [
    ['select', '*'],
    ['is_approved', 'eq.true'],
    ['order', 'city.asc,transport_type.asc'],
  ];
  if (city) query.push(['city', `eq.${city}`]);
  if (transportType) query.push(['transport_type', `eq.${transportType}`]);

  const rows = await supabaseRestRequest('transport_fare_rules', {
    method: 'GET',
    query,
    requireAuth: false,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function fetchTouristScamGuides({
  country = '',
  category = '',
  riskLevel = '',
  signal,
  runtimeConfig,
} = {}) {
  const query = [
    ['select', '*'],
    ['is_approved', 'eq.true'],
    ['order', 'risk_level.desc,last_reviewed_at.desc'],
  ];
  if (country) query.push(['country', `eq.${country}`]);
  if (category) query.push(['category', `eq.${category}`]);
  if (riskLevel) query.push(['risk_level', `eq.${riskLevel}`]);

  const rows = await supabaseRestRequest('tourist_scam_guides', {
    method: 'GET',
    query,
    requireAuth: false,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function listMyCommunityReports(session, { signal, runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('community_price_reports', {
    method: 'GET',
    query: {
      select: '*',
      order: 'created_at.desc',
    },
    session,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function submitCommunityPriceReport(session, input, { runtimeConfig } = {}) {
  const errors = validateCommunityReport(input);
  if (Object.keys(errors).length > 0) {
    throw new ValidationError(Object.values(errors)[0], errors);
  }

  const fingerprint = buildReportFingerprint({
    country: input.country,
    city: input.city,
    category: input.category,
    itemName: input.itemName ?? input.item_name,
    amountPaid: input.amountPaid ?? input.amount_paid,
    currency: input.currency,
    observedDate: input.observedDate ?? input.observed_date,
  });

  // Always force pending/unverified moderation fields; database trigger also enforces this.
  const payload = {
    user_id: session?.user?.id,
    country: String(input.country).trim(),
    city: String(input.city).trim(),
    category: String(input.category).trim(),
    item_name: String(input.itemName ?? input.item_name).trim(),
    amount_paid: Number(input.amountPaid ?? input.amount_paid),
    currency: String(input.currency).trim().toUpperCase(),
    observed_date: String(input.observedDate ?? input.observed_date).trim(),
    location_note: String(input.locationNote ?? input.location_note ?? '').trim(),
    description: String(input.description ?? '').trim(),
    evidence_url: String(input.evidenceUrl ?? input.evidence_url ?? '').trim() || null,
    status: 'pending',
    moderation_status: 'awaiting_review',
    moderated_by: null,
    moderated_at: null,
    report_fingerprint: fingerprint,
  };

  const rows = await supabaseRestRequest('community_price_reports', {
    method: 'POST',
    body: payload,
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function deleteMyPendingReport(session, reportId, { runtimeConfig } = {}) {
  await supabaseRestRequest('community_price_reports', {
    method: 'DELETE',
    query: { id: `eq.${reportId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}
