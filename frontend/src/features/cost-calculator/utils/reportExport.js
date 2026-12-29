import {
  calculateAccommodationLine,
  calculateExpenseLine,
  calculateTransportLine,
  resolveTravellerMetrics,
} from '../calculationEngine';
import { formatCurrency } from '../currencies';
import { calculateTripDays } from '../validators';

export function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

function toCsvLine(cells) {
  return cells.map(escapeCsvCell).join(',');
}

/**
 * Generates an RFC-4180 CSV trip-cost report backed by Phase 3 calculation outputs.
 */
export function buildTripReportCsv({ bundle, calculation, generatedAt = new Date().toISOString() }) {
  const trip = bundle?.trip || {};
  const settings = bundle?.budgetSettings || {};
  const transports = bundle?.transports || [];
  const accommodations = bundle?.accommodations || [];
  const expenses = bundle?.expenses || [];

  const currency = calculation?.primaryCurrency || trip.primary_currency || 'USD';
  const tripDays = calculateTripDays(trip.departure_date, trip.return_date);
  const travellers = resolveTravellerMetrics(trip);
  const tripDates =
    trip.departure_date && trip.return_date
      ? { departureDate: trip.departure_date, returnDate: trip.return_date }
      : null;

  const lines = [];
  lines.push(toCsvLine(['Traveler Helper Platform — True Cost Calculator Report']));
  lines.push(toCsvLine(['Generated At (UTC)', generatedAt]));
  lines.push(toCsvLine(['Trip Name', trip.trip_name || 'Unsaved Draft']));
  lines.push(toCsvLine(['Origin', trip.origin_city || '—']));
  lines.push(
    toCsvLine([
      'Destination',
      [trip.destination_city, trip.destination_country].filter(Boolean).join(', ') || '—',
    ])
  );
  lines.push(toCsvLine(['Travel Dates', `${trip.departure_date || '—'} to ${trip.return_date || '—'} (${tripDays} days)`]));
  lines.push(
    toCsvLine([
      'Travellers',
      `${travellers.total} total (${travellers.adults} adults, ${travellers.children} children)`,
    ])
  );
  lines.push(toCsvLine(['Travel Style', trip.travel_style || 'standard']));
  lines.push(toCsvLine(['Primary Currency', currency]));
  lines.push(
    toCsvLine([
      'Rate Source Notice',
      calculation?.usesDemoRates
        ? 'DEMO DATA: One or more conversions used seeded demonstration exchange rates (illustrative only, not live FX).'
        : settings.rate_source || 'manual',
    ])
  );
  lines.push('');

  lines.push(toCsvLine(['Summary Metric', 'Value']));
  lines.push(toCsvLine(['Total Estimated Cost', formatCurrency(calculation?.grandTotal ?? 0, currency)]));
  lines.push(toCsvLine(['Per-Person Total', formatCurrency(calculation?.perPersonTotal ?? 0, currency)]));
  lines.push(toCsvLine(['Daily Average', formatCurrency(calculation?.dailyAverage ?? 0, currency)]));
  lines.push(toCsvLine(['Target Budget', formatCurrency(calculation?.targetBudget ?? 0, currency)]));
  lines.push(toCsvLine(['Remaining Budget', formatCurrency(calculation?.remainingBudget ?? 0, currency)]));
  lines.push(toCsvLine(['Budget Utilization (%)', `${calculation?.budgetUtilizationPct ?? 0}%`]));
  lines.push(toCsvLine(['Contingency Reserve', formatCurrency(calculation?.subtotals?.contingencyReserve ?? 0, currency)]));
  lines.push(toCsvLine(['FX Conversion & Spread Impact', formatCurrency(calculation?.fxConversionFeeTotal ?? 0, currency)]));
  if (calculation?.actualTotal !== null && calculation?.actualTotal !== undefined) {
    lines.push(toCsvLine(['Recorded Actual Total', formatCurrency(calculation.actualTotal, currency)]));
  }
  lines.push('');

  lines.push(toCsvLine(['Category Breakdown', `Amount (${currency})`, 'Share (%)']));
  for (const cat of calculation?.categoryBreakdown || []) {
    lines.push(toCsvLine([cat.label, cat.amount, `${cat.sharePct}%`]));
  }
  lines.push('');

  lines.push(
    toCsvLine([
      'Entry Type',
      'Section / Mode',
      'Title / Provider / Property',
      'Scope',
      'Billing',
      'Charge Type',
      'Native Currency',
      'Unit / Base',
      'Qty / Nights / Pax',
      'Taxes',
      'Fees / Charges',
      'Line Total (Native)',
      'Estimate or Actual',
      'Recorded Actual (Native)',
    ])
  );

  for (const item of transports) {
    const res = calculateTransportLine({ ...item, currency: item.currency || currency });
    lines.push(
      toCsvLine([
        'Transport',
        item.transport_mode,
        item.provider,
        item.pricing_scope || 'per_person',
        'one_time',
        'fixed',
        item.currency || currency,
        item.base_price,
        item.passengers || 1,
        item.taxes || 0,
        item.additional_charges || 0,
        res.ok ? res.total : 0,
        item.is_estimate === false ? 'Actual/Confirmed' : 'Estimate',
        item.actual_amount ?? '',
      ])
    );
  }

  for (const stay of accommodations) {
    const res = calculateAccommodationLine({ ...stay, currency: stay.currency || currency }, tripDates);
    lines.push(
      toCsvLine([
        'Accommodation',
        'lodging',
        stay.property_name,
        'group',
        'per_night',
        'fixed',
        stay.currency || currency,
        stay.price_per_night,
        `${res.nights || 0} nights x ${stay.rooms || 1} rooms`,
        stay.taxes || 0,
        Number(stay.cleaning_fee || 0) + Number(stay.service_charges || 0),
        res.ok ? res.total : 0,
        stay.is_estimate === false ? 'Actual/Confirmed' : 'Estimate',
        stay.actual_amount ?? '',
      ])
    );
  }

  for (const exp of expenses) {
    const pctBase = calculation?.subtotals?.preContingencySubtotal ?? 0;
    const res = calculateExpenseLine(
      { ...exp, currency: exp.currency || currency },
      { tripDays, travellers, percentageBaseAmount: pctBase, tripDates }
    );
    lines.push(
      toCsvLine([
        'Expense',
        `${exp.section}:${exp.category}`,
        exp.title,
        exp.pricing_scope || 'group',
        exp.billing_cycle || 'one_time',
        exp.charge_type || 'fixed',
        exp.currency || currency,
        exp.unit_amount,
        exp.quantity || 1,
        exp.taxes || 0,
        exp.fees || 0,
        res.ok ? res.total : 0,
        exp.is_estimate === false ? 'Actual/Confirmed' : 'Estimate',
        exp.actual_amount ?? '',
      ])
    );
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

export function slugifyFilename(name = 'trip-cost-report') {
  const clean = String(name || 'trip-cost-report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${clean || 'trip-cost-report'}.csv`;
}

export function downloadCsvFile(filename, csvContent) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

export function buildTripComparisonSummary({ tripA, calcA, tripB, calcB }) {
  const sameCurrency = calcA.primaryCurrency === calcB.primaryCurrency;
  const rows = (calcA.categoryBreakdown || []).map((catA) => {
    const catB = (calcB.categoryBreakdown || []).find((c) => c.key === catA.key) || {
      amount: 0,
      sharePct: 0,
    };
    return {
      key: catA.key,
      label: catA.label,
      amountA: catA.amount,
      amountB: catB.amount,
      delta: sameCurrency ? Number((catB.amount - catA.amount).toFixed(2)) : null,
    };
  });

  return {
    sameCurrency,
    tripAName: tripA?.trip_name || 'Trip A',
    tripBName: tripB?.trip_name || 'Trip B',
    currencyA: calcA.primaryCurrency,
    currencyB: calcB.primaryCurrency,
    grandTotalA: calcA.grandTotal,
    grandTotalB: calcB.grandTotal,
    grandTotalDelta: sameCurrency ? Number((calcB.grandTotal - calcA.grandTotal).toFixed(2)) : null,
    perPersonDelta: sameCurrency ? Number((calcB.perPersonTotal - calcA.perPersonTotal).toFixed(2)) : null,
    rows,
  };
}
