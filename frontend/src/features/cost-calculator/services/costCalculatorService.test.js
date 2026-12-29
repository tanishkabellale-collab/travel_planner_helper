import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  CostCalculatorPersistenceError,
  SupabaseAuthRequiredError,
  SupabaseNotConfiguredError,
  ValidationError,
  supabaseRestRequest,
} from './supabaseRest';
import {
  addTripTraveller,
  createAccommodationItem,
  createExpenseItem,
  createTransportItem,
  createTrip,
  deleteAccommodationItem,
  deleteExpenseItem,
  deleteTransportItem,
  deleteTrip,
  deleteTripTraveller,
  duplicateTrip,
  fetchCurrencyRates,
  fetchDemoScenarios,
  fetchDemoTravelScenarios,
  getTripBundle,
  listSavedTrips,
  syncTripCachedTotal,
  updateAccommodationItem,
  updateExpenseItem,
  updateTransportItem,
  updateTrip,
  updateTripTraveller,
  upsertTripBudgetSettings,
} from './costCalculatorService';

const TEST_CONFIG = {
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-public-key',
  isSupabaseConfigured: true,
};

const UNCONFIGURED = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  isSupabaseConfigured: false,
};

const TEST_SESSION = {
  accessToken: 'user-jwt-token-abc',
  user: { id: 'user-uuid-111', email: 'traveler@example.com' },
};

const VALID_TRIP = {
  tripName: 'Tokyo Spring Trip',
  originCity: 'Mumbai',
  destinationCountry: 'Japan',
  destinationCity: 'Tokyo',
  departureDate: '2026-04-01',
  returnDate: '2026-04-05',
  adultsCount: 2,
  childrenCount: 0,
  travellersTotal: 2,
  primaryCurrency: 'JPY',
  targetBudget: 250000,
  travelStyle: 'standard',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Feature 7 – Supabase PostgREST & Cost Calculator Service', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('throws SupabaseNotConfiguredError when Supabase credentials are missing', async () => {
    await expect(fetchCurrencyRates({ runtimeConfig: UNCONFIGURED })).rejects.toBeInstanceOf(
      SupabaseNotConfiguredError
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('throws SupabaseAuthRequiredError on user-owned operations without session', async () => {
    await expect(listSavedTrips(null, { runtimeConfig: TEST_CONFIG })).rejects.toBeInstanceOf(
      SupabaseAuthRequiredError
    );
    await expect(
      createTrip({ accessToken: '', user: null }, { trip: VALID_TRIP, runtimeConfig: TEST_CONFIG })
    ).rejects.toBeInstanceOf(SupabaseAuthRequiredError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('fetches public read-only currency rates and 20 demo scenarios using anon key', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse([{ code: 'INR', rate_to_usd: 0.0119 }]))
      .mockResolvedValueOnce(jsonResponse([{ scenario_number: 1, demo_label: 'DEMO DATA' }]))
      .mockResolvedValueOnce(jsonResponse([{ scenario_key: 'goa-budget', is_demo: true }]));

    const rates = await fetchCurrencyRates({ runtimeConfig: TEST_CONFIG });
    const scenarios = await fetchDemoScenarios({ runtimeConfig: TEST_CONFIG });
    const travelScenarios = await fetchDemoTravelScenarios({ runtimeConfig: TEST_CONFIG });

    expect(rates).toHaveLength(1);
    expect(scenarios).toHaveLength(1);
    expect(travelScenarios).toHaveLength(1);

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://example.supabase.co/rest/v1/currency_rates?select=*&order=code.asc');
    expect(init.headers.apikey).toBe('anon-public-key');
    expect(init.headers.Authorization).toBe('Bearer anon-public-key');
  });

  it('lists saved trips with encoded search, destination, date filters, and cost sort', async () => {
    fetchSpy.mockResolvedValueOnce(jsonResponse([{ id: 'trip-1', trip_name: 'Tokyo Spring Trip' }]));

    const rows = await listSavedTrips(TEST_SESSION, {
      search: 'Tokyo',
      destination: 'Japan',
      dateFrom: '2026-04-01',
      dateTo: '2026-04-10',
      sortBy: 'cost_desc',
      runtimeConfig: TEST_CONFIG,
    });

    expect(rows).toHaveLength(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toContain('destination_country=ilike.*Japan*');
    expect(url).toContain('departure_date=gte.2026-04-01');
    expect(url).toContain('return_date=lte.2026-04-10');
    expect(url).toContain('order=cached_grand_total.desc.nullslast');
    expect(init.headers.Authorization).toBe('Bearer user-jwt-token-abc');
  });

  it('creates a trip with 1:1 budget settings and travellers, and loads bundle cleanly', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse([{ id: 'trip-101', ...VALID_TRIP, trip_name: VALID_TRIP.tripName }], 201))
      .mockResolvedValueOnce(jsonResponse([{ id: 'cfg-1', trip_id: 'trip-101' }], 201))
      .mockResolvedValueOnce(jsonResponse([{ id: 'trv-1', trip_id: 'trip-101', label: 'Adult 1' }], 201));

    const created = await createTrip(
      TEST_SESSION,
      {
        trip: VALID_TRIP,
        travellers: [{ label: 'Adult 1', travellerType: 'adult' }],
        runtimeConfig: TEST_CONFIG,
      }
    );

    expect(created.trip.id).toBe('trip-101');
    expect(created.budgetSettings.id).toBe('cfg-1');
    expect(created.travellers).toHaveLength(1);
    expect(fetchSpy.mock.calls[0][1].headers.Prefer).toBe('return=representation');

    // Bundle load
    fetchSpy
      .mockResolvedValueOnce(jsonResponse([{ id: 'trip-101', trip_name: 'Tokyo Spring Trip' }]))
      .mockResolvedValueOnce(jsonResponse([{ id: 'trv-1' }]))
      .mockResolvedValueOnce(jsonResponse([{ id: 'cfg-1' }]))
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse([]));

    const bundle = await getTripBundle(TEST_SESSION, 'trip-101', { runtimeConfig: TEST_CONFIG });
    expect(bundle.trip.id).toBe('trip-101');
    expect(bundle.budgetSettings.id).toBe('cfg-1');
  });

  it('rolls back parent trip cleanly when child settings insert fails during createTrip', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse([{ id: 'trip-partial' }], 201))
      .mockResolvedValueOnce(jsonResponse({ code: '23503', message: 'Invalid currency FK' }, 400))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    let caught;
    try {
      await createTrip(TEST_SESSION, { trip: VALID_TRIP, runtimeConfig: TEST_CONFIG });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(CostCalculatorPersistenceError);
    expect(caught.rollbackStatus).toEqual({ attempted: true, succeeded: true });
    expect(caught.message).toMatch(/rolled back cleanly/i);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(fetchSpy.mock.calls[2][1].method).toBe('DELETE');
  });

  it('explicitly reports rollback failure when compensating DELETE also fails', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse([{ id: 'trip-stuck' }], 201))
      .mockResolvedValueOnce(jsonResponse({ code: '23505', message: 'Duplicate settings' }, 409))
      .mockResolvedValueOnce(jsonResponse({ message: 'Network drop during delete' }, 500));

    let caught;
    try {
      await createTrip(TEST_SESSION, { trip: VALID_TRIP, runtimeConfig: TEST_CONFIG });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(CostCalculatorPersistenceError);
    expect(caught.code).toBe('ROLLBACK_FAILED');
    expect(caught.rollbackStatus.attempted).toBe(true);
    expect(caught.rollbackStatus.succeeded).toBe(false);
    expect(caught.rollbackStatus.error).toBeTruthy();
  });

  it('duplicates and deletes trips and syncs cached_grand_total with totals_computed_at', async () => {
    // duplicateTrip -> getTripBundle (6 GETs) + createTrip (2 POSTs) + child batch (2 POSTs)
    fetchSpy
      .mockResolvedValueOnce(jsonResponse([{
        id: 'trip-src',
        trip_name: 'Tokyo Spring Trip',
        origin_city: 'Mumbai',
        destination_country: 'Japan',
        destination_city: 'Tokyo',
        departure_date: '2026-04-01',
        return_date: '2026-04-05',
        adults_count: 2,
        children_count: 0,
        travellers_total: 2,
        primary_currency: 'JPY',
        target_budget: 250000,
        travel_style: 'standard',
      }]))
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse([{
        base_currency: 'JPY',
        target_currency: 'JPY',
        exchange_rate: 1,
        rate_source: 'seeded_demo',
        conversion_fee_pct: 0,
        currency_spread_pct: 0,
        contingency_pct: 10,
      }]))
      .mockResolvedValueOnce(jsonResponse([{ transport_mode: 'flight', provider: 'ANA', base_price: 50000, passengers: 2, pricing_scope: 'per_person', currency: 'JPY' }]))
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse([{ id: 'trip-copy', trip_name: 'Tokyo Copy' }], 201))
      .mockResolvedValueOnce(jsonResponse([{ id: 'cfg-copy' }], 201))
      .mockResolvedValueOnce(jsonResponse([{ id: 'tr-copy' }], 201));

    const dup = await duplicateTrip(TEST_SESSION, 'trip-src', 'Tokyo Copy', { runtimeConfig: TEST_CONFIG });
    expect(dup.trip.id).toBe('trip-copy');
    expect(dup.transports).toHaveLength(1);

    // syncTripCachedTotal -> updates both cached_grand_total and totals_computed_at
    fetchSpy.mockResolvedValueOnce(jsonResponse([{ id: 'trip-copy', cached_grand_total: 110000 }]));
    const synced = await syncTripCachedTotal(
      TEST_SESSION,
      {
        trip: { ...VALID_TRIP, id: 'trip-copy' },
        transports: [{ transportMode: 'flight', provider: 'ANA', basePrice: 50000, passengers: 2, pricingScope: 'per_person', currency: 'JPY' }],
        budgetSettings: { contingencyPct: 10 },
        rates: [{ code: 'JPY', rate_to_usd: 0.0065, rate_source: 'seeded_demo', is_demo: true }],
      },
      { runtimeConfig: TEST_CONFIG }
    );
    expect(synced.calculation.grandTotal).toBe(110000);
    const patchBody = JSON.parse(fetchSpy.mock.calls.at(-1)[1].body);
    expect(patchBody.cached_grand_total).toBe(110000);
    expect(typeof patchBody.totals_computed_at).toBe('string');

    // deleteTrip
    fetchSpy.mockResolvedValueOnce(jsonResponse([{ id: 'trip-copy' }]));
    const deleted = await deleteTrip(TEST_SESSION, 'trip-copy', { runtimeConfig: TEST_CONFIG });
    expect(deleted.deletedId).toBe('trip-copy');
  });

  it('supports CRUD across travellers, budget settings, transport, accommodations, and expenses', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse([{ id: 't-1' }], 201))
      .mockResolvedValueOnce(jsonResponse([{ id: 't-1', label: 'Adult A' }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse([{ id: 'bs-1', trip_id: 'trip-1' }], 201))
      .mockResolvedValueOnce(jsonResponse([{ id: 'tr-1' }], 201))
      .mockResolvedValueOnce(jsonResponse([{ id: 'tr-1', provider: 'JR East' }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse([{ id: 'ac-1' }], 201))
      .mockResolvedValueOnce(jsonResponse([{ id: 'ac-1', property_name: 'Shinjuku Hotel' }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse([{ id: 'ex-1' }], 201))
      .mockResolvedValueOnce(jsonResponse([{ id: 'ex-1', title: 'Ramen' }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const trv = await addTripTraveller(TEST_SESSION, 'trip-1', { label: 'Adult A', travellerType: 'adult' }, { runtimeConfig: TEST_CONFIG });
    expect(trv.id).toBe('t-1');
    await updateTripTraveller(TEST_SESSION, 't-1', 'trip-1', { label: 'Adult A', travellerType: 'adult' }, { runtimeConfig: TEST_CONFIG });
    await deleteTripTraveller(TEST_SESSION, 't-1', { runtimeConfig: TEST_CONFIG });

    await upsertTripBudgetSettings(
      TEST_SESSION,
      'trip-1',
      { baseCurrency: 'INR', targetCurrency: 'JPY', exchangeRate: 1.83, contingencyPct: 10 },
      { runtimeConfig: TEST_CONFIG }
    );
    const upsertCall = fetchSpy.mock.calls[3];
    expect(upsertCall[0]).toContain('on_conflict=trip_id');
    expect(upsertCall[1].headers.Prefer).toBe('resolution=merge-duplicates,return=representation');

    await createTransportItem(TEST_SESSION, 'trip-1', { transportMode: 'train', provider: 'JR', basePrice: 2000, currency: 'JPY' }, { runtimeConfig: TEST_CONFIG });
    await updateTransportItem(TEST_SESSION, 'tr-1', 'trip-1', { transportMode: 'train', provider: 'JR East', basePrice: 2200, currency: 'JPY' }, { runtimeConfig: TEST_CONFIG });
    await deleteTransportItem(TEST_SESSION, 'tr-1', { runtimeConfig: TEST_CONFIG });

    const tripDates = { departureDate: '2026-04-01', returnDate: '2026-04-05' };
    await createAccommodationItem(TEST_SESSION, 'trip-1', { propertyName: 'Hotel', checkInDate: '2026-04-01', checkOutDate: '2026-04-04', pricePerNight: 12000, currency: 'JPY' }, { tripDates, runtimeConfig: TEST_CONFIG });
    await updateAccommodationItem(TEST_SESSION, 'ac-1', 'trip-1', { propertyName: 'Shinjuku Hotel', checkInDate: '2026-04-01', checkOutDate: '2026-04-04', pricePerNight: 12500, currency: 'JPY' }, { tripDates, runtimeConfig: TEST_CONFIG });
    await deleteAccommodationItem(TEST_SESSION, 'ac-1', { runtimeConfig: TEST_CONFIG });

    await createExpenseItem(TEST_SESSION, 'trip-1', { section: 'food', category: 'dining', title: 'Ramen', unitAmount: 1200, expenseDate: '2026-04-02', currency: 'JPY' }, { tripDates, runtimeConfig: TEST_CONFIG });
    await updateExpenseItem(TEST_SESSION, 'ex-1', 'trip-1', { section: 'food', category: 'dining', title: 'Ramen', unitAmount: 1300, expenseDate: '2026-04-02', currency: 'JPY' }, { tripDates, runtimeConfig: TEST_CONFIG });
    await deleteExpenseItem(TEST_SESSION, 'ex-1', { runtimeConfig: TEST_CONFIG });
  });

  it('rejects invalid payloads and out-of-window dates before making network writes', async () => {
    const tripDates = { departureDate: '2026-04-01', returnDate: '2026-04-05' };

    await expect(
      updateTrip(TEST_SESSION, 'trip-1', { ...VALID_TRIP, adultsCount: 3, travellersTotal: 2 }, { runtimeConfig: TEST_CONFIG })
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      createAccommodationItem(
        TEST_SESSION,
        'trip-1',
        { propertyName: 'Outside Stay', checkInDate: '2026-03-30', checkOutDate: '2026-04-02', pricePerNight: 100, currency: 'USD' },
        { tripDates, runtimeConfig: TEST_CONFIG }
      )
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      createExpenseItem(
        TEST_SESSION,
        'trip-1',
        { section: 'food', category: 'meals', title: 'Late Dinner', unitAmount: 20, expenseDate: '2026-04-09', currency: 'USD' },
        { tripDates, runtimeConfig: TEST_CONFIG }
      )
    ).rejects.toBeInstanceOf(ValidationError);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('maps PostgREST 401, RLS 403/42501, constraint, FK, and network errors cleanly', async () => {
    fetchSpy.mockResolvedValueOnce(jsonResponse({ message: 'JWT expired' }, 401));
    await expect(
      supabaseRestRequest('travel_trips', { session: TEST_SESSION, runtimeConfig: TEST_CONFIG })
    ).rejects.toMatchObject({ code: 'AUTH_EXPIRED', status: 401 });

    fetchSpy.mockResolvedValueOnce(jsonResponse({ code: '42501', message: 'new row violates row-level security policy' }, 403));
    await expect(
      supabaseRestRequest('travel_trips', { session: TEST_SESSION, runtimeConfig: TEST_CONFIG })
    ).rejects.toMatchObject({ code: 'RLS_FORBIDDEN', status: 403 });

    fetchSpy.mockResolvedValueOnce(jsonResponse({ code: 'P0001', message: 'expense_date must fall within trip' }, 400));
    await expect(
      supabaseRestRequest('trip_expenses', { session: TEST_SESSION, runtimeConfig: TEST_CONFIG })
    ).rejects.toMatchObject({ code: 'CONSTRAINT_VIOLATION', pgCode: 'P0001' });

    fetchSpy.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(
      supabaseRestRequest('travel_trips', { session: TEST_SESSION, runtimeConfig: TEST_CONFIG })
    ).rejects.toMatchObject({ code: 'NETWORK_ERROR', status: 0 });
  });
});
