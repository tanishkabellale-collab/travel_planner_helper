import { calculateTripCosts } from '../calculationEngine';
import { normalizeCurrencyCode } from '../currencies';
import {
  validateAccommodationItem,
  validateCurrencySettings,
  validateExpenseItem,
  validateTransportItem,
  validateTripConfig,
} from '../validators';
import {
  CostCalculatorPersistenceError,
  ValidationError,
  supabaseRestRequest,
} from './supabaseRest';

function assertNoErrors(errors, summaryMessage) {
  if (Object.keys(errors).length > 0) {
    const firstMsg = Object.values(errors)[0];
    throw new ValidationError(`${summaryMessage}: ${firstMsg}`, errors);
  }
}

function validateTravellerInput(traveller = {}) {
  const errors = {};
  const label = String(traveller.label ?? '').trim();
  const travellerType = traveller.travellerType ?? traveller.traveller_type ?? 'adult';

  if (!label || label.length > 80) {
    errors.label = 'Traveller label must be between 1 and 80 characters.';
  }
  if (!['adult', 'child'].includes(travellerType)) {
    errors.travellerType = 'Traveller type must be adult or child.';
  }
  return errors;
}

function toDbTrip(trip, userId) {
  const adults = Number(trip.adultsCount ?? trip.adults_count ?? 1);
  const children = Number(trip.childrenCount ?? trip.children_count ?? 0);
  const total = Number(trip.travellersTotal ?? trip.travellers_total ?? adults + children);
  return {
    user_id: userId,
    trip_name: String(trip.tripName ?? trip.trip_name).trim(),
    origin_city: String(trip.originCity ?? trip.origin_city ?? '').trim(),
    destination_country: String(trip.destinationCountry ?? trip.destination_country).trim(),
    destination_city: String(trip.destinationCity ?? trip.destination_city ?? '').trim(),
    departure_date: trip.departureDate ?? trip.departure_date,
    return_date: trip.returnDate ?? trip.return_date,
    travellers_total: total,
    adults_count: adults,
    children_count: children,
    primary_currency: normalizeCurrencyCode(trip.primaryCurrency ?? trip.primary_currency),
    target_budget: Number(trip.targetBudget ?? trip.target_budget ?? 0),
    travel_style: trip.travelStyle ?? trip.travel_style ?? 'standard',
    notes: String(trip.notes ?? '').trim(),
  };
}

function toDbBudgetSettings(settings, tripId, userId) {
  return {
    trip_id: tripId,
    user_id: userId,
    base_currency: normalizeCurrencyCode(settings.baseCurrency ?? settings.base_currency),
    target_currency: normalizeCurrencyCode(settings.targetCurrency ?? settings.target_currency),
    exchange_rate: Number(settings.exchangeRate ?? settings.exchange_rate ?? 1),
    rate_source: settings.rateSource ?? settings.rate_source ?? 'seeded_demo',
    conversion_fee_pct: Number(settings.conversionFeePct ?? settings.conversion_fee_pct ?? 1.5),
    currency_spread_pct: Number(settings.currencySpreadPct ?? settings.currency_spread_pct ?? 2.0),
    contingency_pct: Number(settings.contingencyPct ?? settings.contingency_pct ?? 10.0),
    warn_threshold_75: settings.warnThreshold75 ?? settings.warn_threshold_75 ?? true,
    warn_threshold_90: settings.warnThreshold90 ?? settings.warn_threshold_90 ?? true,
  };
}

function toDbTraveller(traveller, tripId, userId) {
  return {
    trip_id: tripId,
    user_id: userId,
    label: String(traveller.label).trim(),
    traveller_type: traveller.travellerType ?? traveller.traveller_type ?? 'adult',
    age_group: String(traveller.ageGroup ?? traveller.age_group ?? '').trim(),
    notes: String(traveller.notes ?? '').trim(),
  };
}

function toDbTransport(item, tripId, userId) {
  const actualRaw = item.actualAmount ?? item.actual_amount;
  return {
    trip_id: tripId,
    user_id: userId,
    transport_mode: item.transportMode ?? item.transport_mode,
    provider: String(item.provider).trim(),
    origin: String(item.origin ?? '').trim(),
    destination: String(item.destination ?? '').trim(),
    base_price: Number(item.basePrice ?? item.base_price ?? 0),
    taxes: Number(item.taxes ?? 0),
    additional_charges: Number(item.additionalCharges ?? item.additional_charges ?? 0),
    passengers: Number(item.passengers ?? 1),
    pricing_scope: item.pricingScope ?? item.pricing_scope ?? 'per_person',
    actual_amount:
      actualRaw === null || actualRaw === undefined || actualRaw === '' ? null : Number(actualRaw),
    currency: normalizeCurrencyCode(item.currency),
    is_estimate: item.isEstimate ?? item.is_estimate ?? true,
  };
}

function toDbAccommodation(stay, tripId, userId) {
  const actualRaw = stay.actualAmount ?? stay.actual_amount;
  return {
    trip_id: tripId,
    user_id: userId,
    property_name: String(stay.propertyName ?? stay.property_name).trim(),
    check_in_date: stay.checkInDate ?? stay.check_in_date,
    check_out_date: stay.checkOutDate ?? stay.check_out_date,
    rooms: Number(stay.rooms ?? 1),
    price_per_night: Number(stay.pricePerNight ?? stay.price_per_night ?? 0),
    cleaning_fee: Number(stay.cleaningFee ?? stay.cleaning_fee ?? 0),
    taxes: Number(stay.taxes ?? 0),
    service_charges: Number(stay.serviceCharges ?? stay.service_charges ?? 0),
    actual_amount:
      actualRaw === null || actualRaw === undefined || actualRaw === '' ? null : Number(actualRaw),
    currency: normalizeCurrencyCode(stay.currency),
    is_estimate: stay.isEstimate ?? stay.is_estimate ?? true,
  };
}

function toDbExpense(expense, tripId, userId) {
  const actualRaw = expense.actualAmount ?? expense.actual_amount;
  const dateRaw = expense.expenseDate ?? expense.expense_date;
  return {
    trip_id: tripId,
    user_id: userId,
    section: expense.section ?? 'other',
    category: String(expense.category).trim(),
    title: String(expense.title).trim(),
    expense_date: dateRaw || null,
    unit_amount: Number(expense.unitAmount ?? expense.unit_amount ?? 0),
    quantity: Number(expense.quantity ?? 1),
    charge_type: expense.chargeType ?? expense.charge_type ?? 'fixed',
    billing_cycle: expense.billingCycle ?? expense.billing_cycle ?? 'one_time',
    pricing_scope: expense.pricingScope ?? expense.pricing_scope ?? 'group',
    taxes: Number(expense.taxes ?? 0),
    fees: Number(expense.fees ?? 0),
    actual_amount:
      actualRaw === null || actualRaw === undefined || actualRaw === '' ? null : Number(actualRaw),
    currency: normalizeCurrencyCode(expense.currency),
    is_estimate: expense.isEstimate ?? expense.is_estimate ?? true,
    notes: String(expense.notes ?? '').trim(),
  };
}

async function rollbackCreatedTrip({ tripId, session, runtimeConfig, originalError }) {
  try {
    await supabaseRestRequest('travel_trips', {
      method: 'DELETE',
      query: { id: `eq.${tripId}` },
      session,
      prefer: 'return=minimal',
      runtimeConfig,
    });
    return new CostCalculatorPersistenceError(
      `${originalError.message} Partial trip record was rolled back cleanly.`,
      {
        code: originalError.code || 'PARTIAL_WRITE_ROLLED_BACK',
        status: originalError.status || 0,
        pgCode: originalError.pgCode || null,
        rollbackStatus: { attempted: true, succeeded: true },
        cause: originalError,
      }
    );
  } catch (rollbackErr) {
    return new CostCalculatorPersistenceError(
      `${originalError.message} Compensating rollback of trip ${tripId} also failed: ${rollbackErr.message}`,
      {
        code: 'ROLLBACK_FAILED',
        status: originalError.status || 0,
        pgCode: originalError.pgCode || null,
        rollbackStatus: {
          attempted: true,
          succeeded: false,
          error: rollbackErr.message,
        },
        cause: originalError,
      }
    );
  }
}

// ---------------------------------------------------------------------------
// Public Read-Only Reference Data
// ---------------------------------------------------------------------------

export async function fetchCurrencyRates({ signal, runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('currency_rates', {
    method: 'GET',
    query: { select: '*', order: 'code.asc' },
    requireAuth: false,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function fetchDemoScenarios({ signal, runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('cost_demo_scenarios', {
    method: 'GET',
    query: { select: '*', is_demo: 'eq.true', order: 'scenario_number.asc' },
    requireAuth: false,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function fetchDemoTravelScenarios({ signal, runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('demo_travel_scenarios', {
    method: 'GET',
    query: { select: '*', is_demo: 'eq.true', order: 'scenario_number.asc' },
    requireAuth: false,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

/**
 * Fetches official MoSPI e-Sankhyiki CPI reference records (public read-only).
 * Always scoped cleanly by baseYear when provided so incompatible base years are never mixed.
 */
export async function fetchOfficialCpiIndices({
  baseYear = '',
  stateName = '',
  sector = '',
  groupCode = '',
  limit = 60,
  signal,
  runtimeConfig,
} = {}) {
  const query = [
    ['select', '*'],
    ['order', 'year.desc,month.desc,state_name.asc'],
    ['limit', String(Math.min(Math.max(1, Number(limit) || 60), 200))],
  ];

  if (String(baseYear || '').trim()) {
    query.push(['base_year', `eq.${String(baseYear).trim()}`]);
  }
  if (String(stateName || '').trim()) {
    query.push(['state_name', `eq.${String(stateName).trim()}`]);
  }
  if (String(sector || '').trim()) {
    query.push(['sector', `eq.${String(sector).trim()}`]);
  }
  if (String(groupCode || '').trim()) {
    query.push(['group_code', `eq.${String(groupCode).trim()}`]);
  }

  const rows = await supabaseRestRequest('official_cpi_indices', {
    method: 'GET',
    query,
    requireAuth: false,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

/**
 * Fetches the latest sync audit record for a given official source (default: `mospi_cpi`).
 */
export async function fetchLatestOfficialSyncRun(
  sourceKey = 'mospi_cpi',
  { signal, runtimeConfig } = {}
) {
  const rows = await supabaseRestRequest('official_data_sync_runs', {
    method: 'GET',
    query: {
      select: '*',
      source_key: `eq.${String(sourceKey || 'mospi_cpi').trim()}`,
      order: 'started_at.desc',
      limit: '1',
    },
    requireAuth: false,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

// ---------------------------------------------------------------------------
// Trips CRUD (Authenticated User Owned)
// ---------------------------------------------------------------------------

export async function listSavedTrips(
  session,
  { search = '', destination = '', dateFrom = '', dateTo = '', sortBy = 'updated_desc', signal, runtimeConfig } = {}
) {
  const query = [
    ['select', '*'],
  ];

  if (destination.trim()) {
    query.push(['destination_country', `ilike.*${destination.trim()}*`]);
  }
  if (dateFrom) {
    query.push(['departure_date', `gte.${dateFrom}`]);
  }
  if (dateTo) {
    query.push(['return_date', `lte.${dateTo}`]);
  }
  if (search.trim()) {
    const term = search.trim();
    query.push(['or', `(trip_name.ilike.*${term}*,destination_country.ilike.*${term}*,destination_city.ilike.*${term}*)`]);
  }

  const orderMap = {
    updated_desc: 'updated_at.desc',
    cost_desc: 'cached_grand_total.desc.nullslast',
    cost_asc: 'cached_grand_total.asc.nullslast',
    date_asc: 'departure_date.asc',
    date_desc: 'departure_date.desc',
  };
  query.push(['order', orderMap[sortBy] || orderMap.updated_desc]);

  const rows = await supabaseRestRequest('travel_trips', {
    method: 'GET',
    query,
    session,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function getTripBundle(session, tripId, { signal, runtimeConfig } = {}) {
  if (!String(tripId || '').trim()) {
    throw new ValidationError('Trip ID is required.', { tripId: 'Trip ID is required.' });
  }

  const idFilter = `eq.${tripId}`;
  const [trips, travellers, settingsRows, transports, accommodations, expenses] = await Promise.all([
    supabaseRestRequest('travel_trips', {
      query: { select: '*', id: idFilter },
      session,
      signal,
      runtimeConfig,
    }),
    supabaseRestRequest('trip_travellers', {
      query: { select: '*', trip_id: idFilter, order: 'created_at.asc' },
      session,
      signal,
      runtimeConfig,
    }),
    supabaseRestRequest('trip_budget_settings', {
      query: { select: '*', trip_id: idFilter },
      session,
      signal,
      runtimeConfig,
    }),
    supabaseRestRequest('trip_transport', {
      query: { select: '*', trip_id: idFilter, order: 'created_at.asc' },
      session,
      signal,
      runtimeConfig,
    }),
    supabaseRestRequest('trip_accommodations', {
      query: { select: '*', trip_id: idFilter, order: 'check_in_date.asc' },
      session,
      signal,
      runtimeConfig,
    }),
    supabaseRestRequest('trip_expenses', {
      query: { select: '*', trip_id: idFilter, order: 'created_at.asc' },
      session,
      signal,
      runtimeConfig,
    }),
  ]);

  const trip = Array.isArray(trips) ? trips[0] : null;
  if (!trip) {
    throw new CostCalculatorPersistenceError(
      'Trip not found or not accessible for the current user.',
      { code: 'NOT_FOUND', status: 404 }
    );
  }

  return {
    trip,
    travellers: Array.isArray(travellers) ? travellers : [],
    budgetSettings: Array.isArray(settingsRows) ? settingsRows[0] || null : null,
    transports: Array.isArray(transports) ? transports : [],
    accommodations: Array.isArray(accommodations) ? accommodations : [],
    expenses: Array.isArray(expenses) ? expenses : [],
  };
}

export async function createTrip(
  session,
  { trip, budgetSettings = null, travellers = [], runtimeConfig } = {}
) {
  const tripErrors = validateTripConfig(trip);
  assertNoErrors(tripErrors, 'Invalid trip configuration');

  const effectiveSettings = budgetSettings || {
    baseCurrency: trip.primaryCurrency ?? trip.primary_currency,
    targetCurrency: trip.primaryCurrency ?? trip.primary_currency,
    exchangeRate: 1,
    rateSource: 'seeded_demo',
    conversionFeePct: 1.5,
    currencySpreadPct: 2.0,
    contingencyPct: 10.0,
  };
  const settingsErrors = validateCurrencySettings(effectiveSettings);
  assertNoErrors(settingsErrors, 'Invalid budget settings');

  for (let i = 0; i < travellers.length; i += 1) {
    assertNoErrors(validateTravellerInput(travellers[i]), `Invalid traveller #${i + 1}`);
  }

  const userId = session?.user?.id;
  const createdTrips = await supabaseRestRequest('travel_trips', {
    method: 'POST',
    body: {
      ...toDbTrip(trip, userId),
      cached_grand_total: null,
      totals_computed_at: null,
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });

  const createdTrip = Array.isArray(createdTrips) ? createdTrips[0] : createdTrips;
  const tripId = createdTrip?.id;
  if (!tripId) {
    throw new CostCalculatorPersistenceError('Trip insert did not return a created record.', {
      code: 'UNEXPECTED_RESPONSE',
    });
  }

  try {
    const createdSettingsRows = await supabaseRestRequest('trip_budget_settings', {
      method: 'POST',
      body: toDbBudgetSettings(effectiveSettings, tripId, userId),
      session,
      prefer: 'return=representation',
      runtimeConfig,
    });

    let createdTravellers = [];
    if (travellers.length > 0) {
      createdTravellers = await supabaseRestRequest('trip_travellers', {
        method: 'POST',
        body: travellers.map((t) => toDbTraveller(t, tripId, userId)),
        session,
        prefer: 'return=representation',
        runtimeConfig,
      });
    }

    return {
      trip: createdTrip,
      budgetSettings: Array.isArray(createdSettingsRows)
        ? createdSettingsRows[0]
        : createdSettingsRows,
      travellers: Array.isArray(createdTravellers) ? createdTravellers : [],
    };
  } catch (childErr) {
    throw await rollbackCreatedTrip({
      tripId,
      session,
      runtimeConfig,
      originalError: childErr,
    });
  }
}

export async function updateTrip(session, tripId, trip, { runtimeConfig } = {}) {
  if (!String(tripId || '').trim()) {
    throw new ValidationError('Trip ID is required.', { tripId: 'Trip ID is required.' });
  }
  const tripErrors = validateTripConfig(trip);
  assertNoErrors(tripErrors, 'Invalid trip configuration');

  const userId = session?.user?.id;
  const rows = await supabaseRestRequest('travel_trips', {
    method: 'PATCH',
    query: { id: `eq.${tripId}` },
    body: toDbTrip(trip, userId),
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });

  const updated = Array.isArray(rows) ? rows[0] : null;
  if (!updated) {
    throw new CostCalculatorPersistenceError('Trip not found or access denied.', {
      code: 'NOT_FOUND',
      status: 404,
    });
  }
  return updated;
}

export async function duplicateTrip(
  session,
  sourceTripId,
  newTripName = '',
  { runtimeConfig } = {}
) {
  const bundle = await getTripBundle(session, sourceTripId, { runtimeConfig });
  const copyName = (newTripName || `${bundle.trip.trip_name} (Copy)`).trim().slice(0, 120);

  const created = await createTrip(
    session,
    {
      trip: { ...bundle.trip, tripName: copyName },
      budgetSettings: bundle.budgetSettings,
      travellers: bundle.travellers,
      runtimeConfig,
    }
  );

  const newTripId = created.trip.id;
  const userId = session.user.id;

  try {
    const [transports, accommodations, expenses] = await Promise.all([
      bundle.transports.length > 0
        ? supabaseRestRequest('trip_transport', {
            method: 'POST',
            body: bundle.transports.map((t) => toDbTransport(t, newTripId, userId)),
            session,
            prefer: 'return=representation',
            runtimeConfig,
          })
        : Promise.resolve([]),
      bundle.accommodations.length > 0
        ? supabaseRestRequest('trip_accommodations', {
            method: 'POST',
            body: bundle.accommodations.map((a) => toDbAccommodation(a, newTripId, userId)),
            session,
            prefer: 'return=representation',
            runtimeConfig,
          })
        : Promise.resolve([]),
      bundle.expenses.length > 0
        ? supabaseRestRequest('trip_expenses', {
            method: 'POST',
            body: bundle.expenses.map((e) => toDbExpense(e, newTripId, userId)),
            session,
            prefer: 'return=representation',
            runtimeConfig,
          })
        : Promise.resolve([]),
    ]);

    return {
      ...created,
      transports: Array.isArray(transports) ? transports : [],
      accommodations: Array.isArray(accommodations) ? accommodations : [],
      expenses: Array.isArray(expenses) ? expenses : [],
    };
  } catch (childErr) {
    throw await rollbackCreatedTrip({
      tripId: newTripId,
      session,
      runtimeConfig,
      originalError: childErr,
    });
  }
}

export async function deleteTrip(session, tripId, { runtimeConfig } = {}) {
  if (!String(tripId || '').trim()) {
    throw new ValidationError('Trip ID is required.', { tripId: 'Trip ID is required.' });
  }
  const rows = await supabaseRestRequest('travel_trips', {
    method: 'DELETE',
    query: { id: `eq.${tripId}` },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new CostCalculatorPersistenceError('Trip not found or access denied.', {
      code: 'NOT_FOUND',
      status: 404,
    });
  }
  return { deletedId: rows[0].id };
}

/**
 * Computes the trip total using Phase 3's calculation engine and persists
 * `cached_grand_total` + `totals_computed_at` together (matching Postgres pair check).
 */
export async function syncTripCachedTotal(
  session,
  { trip, transports = [], accommodations = [], expenses = [], budgetSettings = {}, rates = [] },
  { runtimeConfig } = {}
) {
  const calc = calculateTripCosts({
    trip,
    transports,
    accommodations,
    expenses,
    currencySettings: budgetSettings || {},
    rates,
  });

  if (!calc.ok) {
    throw new ValidationError('Cannot sync cached total while calculation has validation errors.', calc.validation);
  }

  const rows = await supabaseRestRequest('travel_trips', {
    method: 'PATCH',
    query: { id: `eq.${trip.id}` },
    body: {
      cached_grand_total: calc.grandTotal,
      totals_computed_at: new Date().toISOString(),
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });

  return {
    trip: Array.isArray(rows) ? rows[0] : rows,
    calculation: calc,
  };
}

// ---------------------------------------------------------------------------
// Child Records CRUD (Travellers, Budget Settings, Transport, Stays, Expenses)
// ---------------------------------------------------------------------------

export async function addTripTraveller(session, tripId, traveller, { runtimeConfig } = {}) {
  assertNoErrors(validateTravellerInput(traveller), 'Invalid traveller');
  const rows = await supabaseRestRequest('trip_travellers', {
    method: 'POST',
    body: toDbTraveller(traveller, tripId, session?.user?.id),
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function updateTripTraveller(session, travellerId, tripId, traveller, { runtimeConfig } = {}) {
  assertNoErrors(validateTravellerInput(traveller), 'Invalid traveller');
  const rows = await supabaseRestRequest('trip_travellers', {
    method: 'PATCH',
    query: { id: `eq.${travellerId}` },
    body: toDbTraveller(traveller, tripId, session?.user?.id),
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new CostCalculatorPersistenceError('Traveller record not found.', { code: 'NOT_FOUND', status: 404 });
  }
  return rows[0];
}

export async function deleteTripTraveller(session, travellerId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_travellers', {
    method: 'DELETE',
    query: { id: `eq.${travellerId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}

export async function upsertTripBudgetSettings(session, tripId, settings, { runtimeConfig } = {}) {
  assertNoErrors(validateCurrencySettings(settings), 'Invalid budget settings');
  const rows = await supabaseRestRequest('trip_budget_settings', {
    method: 'POST',
    query: { on_conflict: 'trip_id' },
    body: toDbBudgetSettings(settings, tripId, session?.user?.id),
    session,
    prefer: ['resolution=merge-duplicates', 'return=representation'],
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function createTransportItem(session, tripId, item, { runtimeConfig } = {}) {
  assertNoErrors(validateTransportItem(item), 'Invalid transport entry');
  const rows = await supabaseRestRequest('trip_transport', {
    method: 'POST',
    body: toDbTransport(item, tripId, session?.user?.id),
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function updateTransportItem(session, transportId, tripId, item, { runtimeConfig } = {}) {
  assertNoErrors(validateTransportItem(item), 'Invalid transport entry');
  const rows = await supabaseRestRequest('trip_transport', {
    method: 'PATCH',
    query: { id: `eq.${transportId}` },
    body: toDbTransport(item, tripId, session?.user?.id),
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new CostCalculatorPersistenceError('Transport entry not found.', { code: 'NOT_FOUND', status: 404 });
  }
  return rows[0];
}

export async function deleteTransportItem(session, transportId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_transport', {
    method: 'DELETE',
    query: { id: `eq.${transportId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}

export async function createAccommodationItem(session, tripId, stay, { tripDates = null, runtimeConfig } = {}) {
  assertNoErrors(validateAccommodationItem(stay, tripDates), 'Invalid accommodation stay');
  const rows = await supabaseRestRequest('trip_accommodations', {
    method: 'POST',
    body: toDbAccommodation(stay, tripId, session?.user?.id),
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function updateAccommodationItem(session, stayId, tripId, stay, { tripDates = null, runtimeConfig } = {}) {
  assertNoErrors(validateAccommodationItem(stay, tripDates), 'Invalid accommodation stay');
  const rows = await supabaseRestRequest('trip_accommodations', {
    method: 'PATCH',
    query: { id: `eq.${stayId}` },
    body: toDbAccommodation(stay, tripId, session?.user?.id),
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new CostCalculatorPersistenceError('Accommodation stay not found.', { code: 'NOT_FOUND', status: 404 });
  }
  return rows[0];
}

export async function deleteAccommodationItem(session, stayId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_accommodations', {
    method: 'DELETE',
    query: { id: `eq.${stayId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}

export async function createExpenseItem(session, tripId, expense, { tripDates = null, runtimeConfig } = {}) {
  assertNoErrors(validateExpenseItem(expense, tripDates), 'Invalid expense entry');
  const rows = await supabaseRestRequest('trip_expenses', {
    method: 'POST',
    body: toDbExpense(expense, tripId, session?.user?.id),
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function updateExpenseItem(session, expenseId, tripId, expense, { tripDates = null, runtimeConfig } = {}) {
  assertNoErrors(validateExpenseItem(expense, tripDates), 'Invalid expense entry');
  const rows = await supabaseRestRequest('trip_expenses', {
    method: 'PATCH',
    query: { id: `eq.${expenseId}` },
    body: toDbExpense(expense, tripId, session?.user?.id),
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new CostCalculatorPersistenceError('Expense entry not found.', { code: 'NOT_FOUND', status: 404 });
  }
  return rows[0];
}

export async function deleteExpenseItem(session, expenseId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_expenses', {
    method: 'DELETE',
    query: { id: `eq.${expenseId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}
