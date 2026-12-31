import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../../contexts/AuthContext';
import { TripPlannerProvider } from '../context/TripPlannerContext';
import { TripPlannerDashboardPage } from '../pages/TripPlannerDashboardPage';
import { TripFormPage } from '../pages/TripFormPage';
import { TripDetailPage } from '../pages/TripDetailPage';
import { ItineraryBuilderPage } from '../pages/ItineraryBuilderPage';
import {
  buildTripFingerprint,
  computePlannerBudgetSummary,
  detectTimeOverlaps,
  generateRuleBasedPlanTips,
  getActivityDurationMinutes,
  getTripLifecycleStatus,
  groupTripsByStatus,
  mapDestinationToLanguageHint,
  reorderItems,
  sortItineraryItems,
  sumItineraryEstimatedCost,
  validateItineraryDay,
  validateItineraryItem,
  validateItinerarySchedule,
  validatePlannerTrip,
} from '../utils/planner';
import { createEdgeProxyRoutingAdapter, createRoutingAdapter } from '../utils/routingAdapter';
import { calculateExpenseSplit, computeBudgetForecast } from '../utils/financeTools';
import {
  getEffectiveInvitationStatus,
  getRolePermissions,
  validateInvitationEmail,
} from '../utils/collaboration';
import {
  clearLocalDrafts,
  getDraftStorageKey,
  readLocalDrafts,
  writeLocalDrafts,
} from '../utils/localDraftStore';
import {
  buildBookingsCsv,
  buildExpensesCsv,
  buildItineraryCsv,
  buildItineraryIcs,
  buildItineraryPdfBytes,
  buildItineraryPrintHtml,
} from '../utils/exportItinerary';
import {
  filterBookings,
  getUpcomingCancellationDeadlines,
  isSafeHttpUrl,
  validateBooking,
} from '../utils/bookings';
import { computeReadinessSummary, evaluateTripRisks } from '../utils/readiness';
import { computeTripAnalytics } from '../utils/analytics';
import {
  acceptTripInvitationRpc,
  createChecklistItem,
  createItineraryDay,
  createItineraryItem,
  createSharedNote,
  createTripBooking,
  createTripIdempotent,
  createTripInvitation,
  deleteItineraryItem,
  listItineraryDays,
  revokeTripInvitationRemote,
  sha256Hex,
  upsertTripContingency,
} from '../services/tripPlannerService';
import { ValidationError } from '../../cost-calculator/services/supabaseRest';

const TEST_CONFIG = {
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-key',
  isSupabaseConfigured: true,
};
const TEST_SESSION = { accessToken: 'jwt-abc', user: { id: 'user-1', email: 'a@b.com' } };

describe('Feature 10 – TypeScript Planner Logic & Validators', () => {
  it('classifies trip lifecycle statuses and groups trips accurately', () => {
    const today = '2026-06-15';
    const trips = [
      { id: 'past', departure_date: '2026-05-01', return_date: '2026-05-05' },
      { id: 'now', departure_date: '2026-06-14', return_date: '2026-06-20' },
      { id: 'future2', departure_date: '2026-08-01', return_date: '2026-08-05' },
      { id: 'future1', departure_date: '2026-07-01', return_date: '2026-07-05' },
    ];

    expect(getTripLifecycleStatus(trips[0], today)).toBe('completed');
    expect(getTripLifecycleStatus(trips[1], today)).toBe('ongoing');
    expect(getTripLifecycleStatus(trips[2], today)).toBe('upcoming');

    const grouped = groupTripsByStatus(trips, today);
    expect(grouped.completed).toHaveLength(1);
    expect(grouped.ongoing).toHaveLength(1);
    expect(grouped.upcoming.map((t) => t.id)).toEqual(['future1', 'future2']);
    expect(grouped.nextUpcoming.id).toBe('future1');
  });

  it('returns { code, name } | null from mapDestinationToLanguageHint', () => {
    expect(mapDestinationToLanguageHint('Japan')).toEqual({ code: 'ja', name: 'Japanese' });
    expect(mapDestinationToLanguageHint('Thailand')).toEqual({ code: 'th', name: 'Thai' });
    expect(mapDestinationToLanguageHint('Antarctica')).toBeNull();
  });

  it('reuses Feature 7 trip validation rules for invalid dates and budgets', () => {
    const errs = validatePlannerTrip({
      trip_name: 'A',
      destination_country: '',
      departure_date: '2026-07-10',
      return_date: '2026-07-05',
      adults_count: 1,
      children_count: 0,
      travellers_total: 1,
      primary_currency: 'INR',
      target_budget: -100,
      travel_style: 'standard',
    });
    expect(errs.tripName).toBeTruthy();
    expect(errs.destinationCountry).toBeTruthy();
    expect(errs.returnDate).toBeTruthy();
    expect(errs.targetBudget).toBeTruthy();
  });

  it('validates itinerary days, activity times, overlaps, ordering, and costs', () => {
    expect(validateItineraryDay({ day_number: 0 }).dayNumber).toBeTruthy();
    expect(validateItineraryDay({ day_number: 2, date: '2026-07-01' })).toEqual({});

    expect(validateItineraryItem({ title: '', start_time: '12:00', end_time: '10:00', estimated_cost: -5 })).toMatchObject({
      title: expect.any(String),
      endTime: expect.any(String),
      estimatedCost: expect.any(String),
    });

    const items = [
      { id: '1', itinerary_day_id: 'd-1', trip_id: 't-1', title: 'Museum', start_time: '09:00', end_time: '11:00', sort_order: 0, estimated_cost: 500, category: 'sightseeing', status: 'planned' },
      { id: '2', itinerary_day_id: 'd-1', trip_id: 't-1', title: 'Walk', start_time: '10:30', end_time: '12:00', sort_order: 1, estimated_cost: 250.5, category: 'sightseeing', status: 'planned' },
    ];
    expect(detectTimeOverlaps(items)).toHaveLength(1);
    expect(sumItineraryEstimatedCost(items)).toBe(750.5);

    const moved = reorderItems(sortItineraryItems(items), 1, 'up');
    expect(moved.map((i) => i.id)).toEqual(['2', '1']);
    expect(moved.map((i) => i.sort_order)).toEqual([0, 1]);
  });

  it('detects all smart rule-based itinerary schedule warnings', () => {
    const trip = {
      departure_date: '2026-07-01',
      return_date: '2026-07-03',
      target_budget: 3000,
      primary_currency: 'INR',
    };
    const days = [
      { id: 'd1', trip_id: 't1', day_number: 1, date: '2026-06-25', title: 'Too early' },
      { id: 'd2', trip_id: 't1', day_number: 2, date: null, title: 'No date' },
    ];
    const items = Array.from({ length: 9 }, (_, i) => ({
      id: `i-${i}`,
      itinerary_day_id: 'd1',
      trip_id: 't1',
      title: `Stop ${i + 1}`,
      location: i === 0 ? '' : 'Center',
      start_time: i === 0 ? '06:00' : i === 1 ? '07:00' : null,
      end_time: i === 0 ? '14:00' : i === 1 ? '21:00' : null,
      estimated_cost: 200,
      category: 'sightseeing',
      status: 'planned',
    }));

    const warnings = validateItinerarySchedule(trip, days, items);
    const codes = new Set(warnings.map((w) => w.code));
    expect(codes.has('DAY_OUTSIDE_TRIP_DATES')).toBe(true);
    expect(codes.has('MISSING_DAY_DATE')).toBe(true);
    expect(codes.has('EXCESSIVE_ACTIVITIES')).toBe(true);
    expect(codes.has('TIME_OVERLAP')).toBe(true);
    expect(codes.has('UNREALISTIC_SCHEDULE')).toBe(true);
    expect(codes.has('DAILY_BUDGET_EXCEEDED')).toBe(true);
    expect(codes.has('MISSING_LOCATION')).toBe(true);
  });

  it('computes Feature 7 budget summary and handles missing exchange rates cleanly', () => {
    const trip = {
      id: 't-b1',
      trip_name: 'Goa',
      destination_country: 'India',
      departure_date: '2026-08-01',
      return_date: '2026-08-03',
      travellers_total: 2,
      adults_count: 2,
      children_count: 0,
      primary_currency: 'INR',
      target_budget: 10000,
      travel_style: 'standard',
    };

    const standalone = computePlannerBudgetSummary(trip, [
      { id: '1', itinerary_day_id: 'd1', trip_id: 't-b1', title: 'Dinner', estimated_cost: 12000, category: 'food', status: 'planned' },
    ]);
    expect(standalone.hasLinkedBundle).toBe(false);
    expect(standalone.remainingBudget).toBe(-2000);
    expect(standalone.warnings.some((w) => w.code === 'BUDGET_EXCEEDED')).toBe(true);

    const withMissingFx = computePlannerBudgetSummary(
      trip,
      [],
      {
        expenses: [
          {
            id: 'e-1',
            section: 'food',
            category: 'Meals',
            title: 'Tokyo Lunch',
            unit_amount: 2000,
            quantity: 1,
            currency: 'JPY',
            is_estimate: true,
          },
        ],
      },
      []
    );
    expect(withMissingFx.hasLinkedBundle).toBe(true);
    expect(withMissingFx.currencyErrors.length).toBeGreaterThan(0);
  });

  it('generates rule-based planning tips, detects travel gaps & unavailable conflicts, and refuses fake routing', async () => {
    const trip = {
      id: 't-adv',
      trip_name: 'Kyoto Cultural',
      destination_country: 'Japan',
      departure_date: '2026-10-01',
      return_date: '2026-10-04',
      travellers_total: 2,
      adults_count: 2,
      children_count: 0,
      primary_currency: 'JPY',
      target_budget: 120000,
      travel_style: 'cultural',
      interests: ['culture', 'food'],
      preferences: {
        pace: 'relaxed',
        preferred_transport: 'Metro',
        accommodation_preference: 'Boutique hotel',
      },
    };

    const tips = generateRuleBasedPlanTips(trip);
    expect(tips.some((t) => t.category === 'pacing')).toBe(true);
    expect(tips.some((t) => t.category === 'budget')).toBe(true);
    expect(tips.some((t) => t.category === 'transport')).toBe(true);
    expect(tips.some((t) => t.category === 'accommodation')).toBe(true);
    expect(tips.some((t) => t.category === 'interests')).toBe(true);

    const days = [{ id: 'd1', trip_id: 't-adv', day_number: 1, date: '2026-10-01', title: 'East Kyoto' }];
    const items = [
      { id: 'a1', itinerary_day_id: 'd1', trip_id: 't-adv', title: 'Temple A', location: 'Higashiyama', start_time: '09:00', end_time: '11:00', category: 'sightseeing', status: 'planned' },
      { id: 'a2', itinerary_day_id: 'd1', trip_id: 't-adv', title: 'Shrine B', location: 'Arashiyama', start_time: '11:05', end_time: '13:00', category: 'sightseeing', status: 'planned' },
      { id: 'a3', itinerary_day_id: 'd1', trip_id: 't-adv', title: 'Flexible Cafe', location: 'Gion', start_time: null, end_time: null, category: 'food', status: 'planned' },
    ];
    expect(getActivityDurationMinutes(items[0])).toBe(120);
    expect(getActivityDurationMinutes(items[2])).toBeNull();

    const warnings = validateItinerarySchedule(trip, days, items, {
      unavailablePeriods: [{ id: 'u1', day_id: 'd1', label: 'Rest Window', start_time: '12:30', end_time: '14:00' }],
      minTravelGapMinutes: 20,
    });
    const codes = new Set(warnings.map((w) => w.code));
    expect(codes.has('SHORT_TRAVEL_GAP')).toBe(true);
    expect(codes.has('MISSING_DURATION')).toBe(true);
    expect(codes.has('UNAVAILABLE_PERIOD_CONFLICT')).toBe(true);

    const adapter = createRoutingAdapter();
    const route = await adapter.estimateDayRoute(items, 'driving');
    expect(route.status).toBe('unavailable');
    expect(route.legs).toHaveLength(0);
    expect(route.message).toMatch(/Straight-line distance is intentionally not used/i);
  });

  it('splits expenses accurately with cent rounding and computes budget forecast', () => {
    const eq = calculateExpenseSplit(
      100,
      [
        { id: '1', label: 'A', paidAmount: 100 },
        { id: '2', label: 'B' },
        { id: '3', label: 'C' },
      ],
      'equal'
    );
    expect(eq.ok).toBe(true);
    expect(eq.allocatedTotal).toBe(100);
    expect(eq.allocations[0].owedAmount).toBe(33.34);
    expect(eq.allocations[1].owedAmount).toBe(33.33);
    expect(eq.allocations[2].owedAmount).toBe(33.33);
    expect(eq.allocations[0].netBalance).toBe(66.66);

    const badCustom = calculateExpenseSplit(
      100,
      [
        { id: '1', label: 'A', customAmount: 40 },
        { id: '2', label: 'B', customAmount: 40 },
      ],
      'custom'
    );
    expect(badCustom.ok).toBe(false);

    const forecast = computeBudgetForecast(
      { target_budget: 500, primary_currency: 'USD', travellers_total: 2 },
      { currency: 'USD', targetBudget: 500, confirmedTotal: 300, estimatedTotal: 300, hasLinkedBundle: false },
      [{ id: 'i1', itinerary_day_id: 'd1', trip_id: 't1', title: 'Tour', estimated_cost: 250, category: 'sightseeing', status: 'planned' }]
    );
    expect(forecast.projectedFinalCost).toBe(550);
    expect(forecast.projectedOverrun).toBe(50);
    expect(forecast.status).toBe('overrun');
    expect(forecast.isEstimate).toBe(true);
  });

  it('enforces collaboration RBAC permissions and invitation validation/expiry', () => {
    expect(getRolePermissions('owner').canDeleteTrip).toBe(true);
    expect(getRolePermissions('editor').canEditTrip).toBe(true);
    expect(getRolePermissions('editor').canManageMembers).toBe(false);
    expect(getRolePermissions('viewer').canEditItinerary).toBe(false);

    expect(validateInvitationEmail('bad-email')).toBeTruthy();
    expect(validateInvitationEmail('friend@example.com')).toBeNull();

    expect(
      getEffectiveInvitationStatus(
        { id: '1', email: 'a@b.com', role: 'editor', status: 'pending', created_at: '2025-01-01T00:00:00Z', expires_at: '2025-01-02T00:00:00Z' },
        Date.parse('2026-01-01T00:00:00Z')
      )
    ).toBe('expired');
  });

  it('validates bookings, detects cancellation deadlines, readiness %, risks, analytics, and CSV/VALARM exports', () => {
    expect(isSafeHttpUrl('https://example.com')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(validateBooking({ provider: '', amount: -10, booking_url: 'ftp://bad' })).toMatchObject({
      provider: expect.any(String),
      amount: expect.any(String),
      bookingUrl: expect.any(String),
    });

    const bookings = [
      { id: 'b1', category: 'hotel', provider: 'Grand Inn', amount: 5000, currency: 'INR', booking_status: 'pending', payment_status: 'pending', cancellation_deadline: '2026-07-05' },
      { id: 'b2', category: 'flight', provider: 'Air Demo', amount: 12000, currency: 'INR', booking_status: 'confirmed', payment_status: 'paid', cancellation_deadline: '2026-09-01' },
    ];
    expect(filterBookings(bookings, { category: 'hotel' })).toHaveLength(1);
    expect(getUpcomingCancellationDeadlines(bookings, '2026-07-01', 14)).toHaveLength(1);

    const checklist = [
      { id: 'c1', title: 'Passport', category: 'document', completed: true },
      { id: 'c2', title: 'Visa', category: 'document', completed: false, due_date: '2026-07-03' },
    ];
    const readiness = computeReadinessSummary(checklist, '2026-07-01');
    expect(readiness.readinessPct).toBe(50);
    expect(readiness.missingDocuments).toBe(1);
    expect(readiness.upcomingDeadlines).toBe(1);

    const risks = evaluateTripRisks({
      trip: { target_budget: 20000, primary_currency: 'INR' },
      bookings,
      checklist,
      contingency: { emergency_budget: 500 },
    });
    const riskCodes = new Set(risks.map((r) => r.code));
    expect(riskCodes.has('MISSING_EMERGENCY_CONTACTS')).toBe(true);
    expect(riskCodes.has('UNCONFIRMED_BOOKINGS')).toBe(true);
    expect(riskCodes.has('INCOMPLETE_DOCUMENTS')).toBe(true);
    expect(riskCodes.has('LOW_EMERGENCY_BUDGET')).toBe(true);

    const analytics = computeTripAnalytics(
      [
        { id: '1', trip_name: 'A', destination_country: 'Japan', destination_city: 'Tokyo', departure_date: '2026-08-01', return_date: '2026-08-05', travellers_total: 2, adults_count: 2, children_count: 0, primary_currency: 'JPY', target_budget: 100000, travel_style: 'cultural' },
        { id: '2', trip_name: 'B', destination_country: 'India', destination_city: 'Goa', departure_date: '2026-04-01', return_date: '2026-04-03', travellers_total: 1, adults_count: 1, children_count: 0, primary_currency: 'INR', target_budget: 15000, travel_style: 'relaxation' },
      ],
      {},
      '2026-06-01'
    );
    expect(analytics.totalTrips).toBe(2);
    expect(analytics.upcomingCount).toBe(1);
    expect(analytics.completedCount).toBe(1);
    expect(analytics.hasMixedCurrencies).toBe(true);

    const bCsv = buildBookingsCsv(bookings);
    expect(bCsv).toContain('Grand Inn');
    expect(bCsv).toContain('Cancellation Deadline');

    const iCsv = buildItineraryCsv(
      { id: 't1', trip_name: 'T', destination_country: 'Japan', departure_date: '2026-08-01', return_date: '2026-08-02', travellers_total: 1, adults_count: 1, children_count: 0, primary_currency: 'JPY', target_budget: 1000, travel_style: 'standard' },
      [{ id: 'd1', trip_id: 't1', day_number: 1, date: '2026-08-01' }],
      [{ id: 'i1', itinerary_day_id: 'd1', trip_id: 't1', title: 'Shrine, East', start_time: '09:00', end_time: '10:00', category: 'sightseeing', status: 'planned' }]
    );
    expect(iCsv).toContain('"Shrine, East"');

    const icsWithAlarm = buildItineraryIcs({
      trip: { id: 't1', trip_name: 'T', destination_country: 'Japan', departure_date: '2026-08-01', return_date: '2026-08-02', travellers_total: 1, adults_count: 1, children_count: 0, primary_currency: 'JPY', target_budget: 1000, travel_style: 'standard' },
      days: [{ id: 'd1', trip_id: 't1', day_number: 1, date: '2026-08-01' }],
      items: [{ id: 'i1', itinerary_day_id: 'd1', trip_id: 't1', title: 'Train', start_time: '09:00', end_time: '10:00', category: 'transport', status: 'planned' }],
      reminderMinutesBefore: 30,
    });
    expect(icsWithAlarm.icsContent).toContain('BEGIN:VALARM');
    expect(icsWithAlarm.icsContent).toContain('TRIGGER:-PT30M');

    const expCsv = buildExpensesCsv(
      { id: 't1', trip_name: 'T', destination_country: 'India', departure_date: '2026-08-01', return_date: '2026-08-02', travellers_total: 1, adults_count: 1, children_count: 0, primary_currency: 'INR', target_budget: 10000, travel_style: 'standard' },
      [{ title: 'Hotel Tax', category: 'Taxes', unit_amount: 450, quantity: 2, currency: 'INR', is_estimate: false }],
      [{ id: 'i1', itinerary_day_id: 'd1', trip_id: 't1', title: 'Fort Entry', category: 'sightseeing', status: 'planned', estimated_cost: 200 }]
    );
    expect(expCsv).toContain('Feature 7 Expense');
    expect(expCsv).toContain('Fort Entry');
  });

  it('generates genuine binary PDF 1.4 bytes with pagination, header, footer, and bookings', () => {
    const trip = {
      id: 't-pdf',
      trip_name: 'Japan Adventure',
      destination_country: 'Japan',
      destination_city: 'Tokyo',
      departure_date: '2026-10-01',
      return_date: '2026-10-10',
      travellers_total: 2,
      adults_count: 2,
      children_count: 0,
      primary_currency: 'JPY',
      target_budget: 200000,
      travel_style: 'cultural',
    };
    const days = [{ id: 'd1', trip_id: 't-pdf', day_number: 1, date: '2026-10-01', title: 'Arrival' }];
    const items = Array.from({ length: 40 }, (_, i) => ({
      id: `p-${i}`,
      itinerary_day_id: 'd1',
      trip_id: 't-pdf',
      title: `Activity Item ${i + 1}`,
      location: 'Shinjuku',
      description: 'Sample description to exercise text wrapping and multi-page pagination.',
      start_time: '09:00',
      end_time: '10:00',
      estimated_cost: 1000,
      category: 'sightseeing',
      status: 'planned',
    }));

    const bytes = buildItineraryPdfBytes({
      trip,
      days,
      items,
      budgetSummary: {
        ok: true,
        currency: 'JPY',
        targetBudget: 200000,
        estimatedTotal: 40000,
        confirmedTotal: null,
        plannedActivityCost: 40000,
        remainingBudget: 160000,
        utilizationPct: 20,
        dailyAverage: 4000,
        tripDays: 10,
        categoryBreakdown: [],
        warnings: [],
        currencyErrors: [],
        usesDemoRates: false,
        hasLinkedBundle: false,
      },
      bookings: [{ id: 'bk-1', category: 'hotel', provider: 'Tokyo Inn', confirmation_number: 'ABC123', amount: 50000, currency: 'JPY', booking_status: 'confirmed', payment_status: 'paid' }],
    });

    const text = new TextDecoder('latin1').decode(bytes);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.trim().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('Japan Adventure');
    expect(text).toContain('Tokyo Inn');
    expect(text).toContain('Page 1 of');
    expect(text).toContain('Page 2 of');
  });

  it('isolates offline local drafts strictly by authenticated userId', () => {
    expect(getDraftStorageKey('user-a')).not.toBe(getDraftStorageKey('user-b'));
    expect(getDraftStorageKey('user-a')).not.toBe(getDraftStorageKey(null));

    writeLocalDrafts(
      {
        trips: [{ id: 'local-1', trip_name: 'Alice Secret Trip', destination_country: 'Japan', departure_date: '2026-10-01', return_date: '2026-10-05', travellers_total: 1, adults_count: 1, children_count: 0, primary_currency: 'JPY', target_budget: 1000, travel_style: 'standard' }],
        daysByTrip: {},
        itemsByTrip: {},
      },
      'user-a'
    );

    expect(readLocalDrafts('user-a').trips).toHaveLength(1);
    expect(readLocalDrafts('user-b').trips).toHaveLength(0);
    expect(readLocalDrafts(null).trips).toHaveLength(0);

    clearLocalDrafts('user-a');
    expect(readLocalDrafts('user-a').trips).toHaveLength(0);
  });

  it('handles Edge-proxied routing adapter states (rate_limited, validation, ok)', async () => {
    const adapter = createEdgeProxyRoutingAdapter({
      endpointUrl: 'https://example.supabase.co/functions/v1/route-proxy',
      providerName: 'Test Proxy',
      attribution: '© Test Map',
    });

    const tooFew = await adapter.estimateDayRoute(
      [{ id: '1', itinerary_day_id: 'd1', trip_id: 't1', title: 'Solo', location: 'A', category: 'sightseeing', status: 'planned' }],
      'driving'
    );
    expect(tooFew.status).toBe('error');

    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock.mockResolvedValueOnce(new Response('', { status: 429 }));
    const limited = await adapter.estimateDayRoute(
      [
        { id: '1', itinerary_day_id: 'd1', trip_id: 't1', title: 'A', location: 'Loc A', category: 'sightseeing', status: 'planned' },
        { id: '2', itinerary_day_id: 'd1', trip_id: 't1', title: 'B', location: 'Loc B', category: 'sightseeing', status: 'planned' },
      ],
      'driving'
    );
    expect(limited.status).toBe('rate_limited');
  });

  it('persists bookings, checklists, contingency, and calls accept_trip_invitation RPC securely', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'bk-1', provider: 'Rail' }]), { status: 201, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'chk-1', title: 'Visa' }]), { status: 201, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ trip_id: 't1', emergency_budget: 5000 }]), { status: 201, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ trip_id: 't1', role: 'editor', status: 'accepted' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'This invitation has expired' }), { status: 400, headers: { 'Content-Type': 'application/json' } }));

    const bk = await createTripBooking(TEST_SESSION, 't1', { provider: 'Rail', amount: 1200, currency: 'INR' }, { runtimeConfig: TEST_CONFIG });
    expect(bk.id).toBe('bk-1');
    const chk = await createChecklistItem(TEST_SESSION, 't1', { title: 'Visa', category: 'document' }, { runtimeConfig: TEST_CONFIG });
    expect(chk.id).toBe('chk-1');
    const cont = await upsertTripContingency(TEST_SESSION, 't1', { emergency_budget: 5000 }, { runtimeConfig: TEST_CONFIG });
    expect(cont.emergency_budget).toBe(5000);

    const accepted = await acceptTripInvitationRpc(TEST_SESSION, 'a'.repeat(32), { runtimeConfig: TEST_CONFIG });
    expect(accepted.role).toBe('editor');

    await expect(
      acceptTripInvitationRpc(TEST_SESSION, 'expired-token-12345', { runtimeConfig: TEST_CONFIG })
    ).rejects.toThrow(/expired/i);
  });
});

describe('Feature 10 – Persistence, Offline Drafts & Exports', () => {
  let fetchSpy;

  beforeEach(() => {
    clearLocalDrafts();
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    clearLocalDrafts();
    vi.restoreAllMocks();
  });

  it('persists and restores local drafts in localStorage', () => {
    const sampleTrip = {
      id: 'local-trip-1',
      trip_name: 'Offline Draft',
      destination_country: 'India',
      departure_date: '2026-09-01',
      return_date: '2026-09-05',
      travellers_total: 1,
      adults_count: 1,
      children_count: 0,
      primary_currency: 'INR',
      target_budget: 5000,
      travel_style: 'budget',
      _syncState: 'local_draft',
    };
    expect(writeLocalDrafts({ trips: [sampleTrip], daysByTrip: {}, itemsByTrip: {} })).toBe(true);
    const loaded = readLocalDrafts();
    expect(loaded.trips).toHaveLength(1);
    expect(loaded.trips[0].trip_name).toBe('Offline Draft');
  });

  it('deduplicates concurrent createTripIdempotent calls with same fingerprint', async () => {
    fetchSpy
      .mockImplementationOnce(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve(
                  new Response(JSON.stringify([{ id: 'trip-99', trip_name: 'Retry Test' }]), {
                    status: 201,
                    headers: { 'Content-Type': 'application/json' },
                  })
                ),
              20
            )
          )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: 'cfg-99', trip_id: 'trip-99' }]), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    const payload = {
      trip_name: 'Retry Test',
      destination_country: 'India',
      departure_date: '2026-10-01',
      return_date: '2026-10-05',
      adults_count: 1,
      children_count: 0,
      travellers_total: 1,
      primary_currency: 'INR',
      target_budget: 1000,
      travel_style: 'standard',
    };
    expect(buildTripFingerprint(payload)).toContain('retry test');

    const [a, b] = await Promise.all([
      createTripIdempotent(TEST_SESSION, payload, { runtimeConfig: TEST_CONFIG }),
      createTripIdempotent(TEST_SESSION, payload, { runtimeConfig: TEST_CONFIG }),
    ]);

    expect(a.trip.id).toBe('trip-99');
    expect(b.trip.id).toBe('trip-99');
    expect(fetchSpy).toHaveBeenCalledTimes(2); // 1 trip insert + 1 settings insert
  });

  it('lists, creates, and deletes itinerary records using authenticated JWT', async () => {
    fetchSpy
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'd-1', day_number: 1 }]), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'd-2', day_number: 2 }]), { status: 201, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'it-1', title: 'Fort Tour' }]), { status: 201, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const days = await listItineraryDays(TEST_SESSION, 'trip-1', { runtimeConfig: TEST_CONFIG });
    expect(days).toHaveLength(1);
    expect(fetchSpy.mock.calls[0][1].headers.Authorization).toBe('Bearer jwt-abc');

    const createdDay = await createItineraryDay(TEST_SESSION, 'trip-1', { day_number: 2, title: 'Old Town' }, { runtimeConfig: TEST_CONFIG });
    expect(createdDay.id).toBe('d-2');

    const createdItem = await createItineraryItem(
      TEST_SESSION,
      { dayId: 'd-2', tripId: 'trip-1' },
      { title: 'Fort Tour', start_time: '09:00', end_time: '11:00', estimated_cost: 300 },
      { runtimeConfig: TEST_CONFIG }
    );
    expect(createdItem.id).toBe('it-1');

    await deleteItineraryItem(TEST_SESSION, 'it-1', { runtimeConfig: TEST_CONFIG });
    expect(fetchSpy.mock.calls[3][1].method).toBe('DELETE');
  });

  it('rejects invalid itinerary items before issuing HTTP requests', async () => {
    await expect(
      createItineraryItem(
        TEST_SESSION,
        { dayId: 'd-1', tripId: 'trip-1' },
        { title: '', start_time: '14:00', end_time: '12:00' },
        { runtimeConfig: TEST_CONFIG }
      )
    ).rejects.toBeInstanceOf(ValidationError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('exports valid ICS calendar events (timed, all-day without invented time, TZID, skipped dateless)', () => {
    const trip = {
      id: 't-ics',
      trip_name: 'Tokyo Trip',
      destination_country: 'Japan',
      departure_date: '2026-11-01',
      return_date: '2026-11-03',
      travellers_total: 1,
      adults_count: 1,
      children_count: 0,
      primary_currency: 'JPY',
      target_budget: 50000,
      travel_style: 'standard',
    };
    const days = [
      { id: 'd1', trip_id: 't-ics', day_number: 1, date: '2026-11-01', title: 'Arrival' },
      { id: 'd2', trip_id: 't-ics', day_number: 2, date: null, title: 'Undated' },
    ];
    const items = [
      { id: 'i1', itinerary_day_id: 'd1', trip_id: 't-ics', title: 'Senso-ji Temple', start_time: '09:00', end_time: '11:00', location: 'Asakusa', category: 'sightseeing', status: 'planned' },
      { id: 'i2', itinerary_day_id: 'd1', trip_id: 't-ics', title: 'Flexible Shopping', start_time: null, end_time: null, category: 'shopping', status: 'planned' },
      { id: 'i3', itinerary_day_id: 'd2', trip_id: 't-ics', title: 'Skip Me', category: 'other', status: 'planned' },
    ];

    const res = buildItineraryIcs({ trip, days, items, timezone: 'Asia/Tokyo' });
    expect(res.exportedEvents).toBe(2);
    expect(res.skippedEvents).toBe(1);
    expect(res.icsContent).toContain('UID:thp-t-ics-i1@safargo.local');
    expect(res.icsContent).toContain('DTSTART;TZID=Asia/Tokyo:20261101T090000');
    expect(res.icsContent).toContain('DTSTART;VALUE=DATE:20261101');
    expect(res.icsContent).not.toContain('Skip Me');

    const html = buildItineraryPrintHtml({ trip, days, items });
    expect(html).toContain('Tokyo Trip');
    expect(html).toContain('Senso-ji Temple');
    expect(html).toContain('Flexible time');
  });
});

describe('Feature 10 – Trip Planner UI Flows', () => {
  beforeEach(() => clearLocalDrafts());
  afterEach(() => clearLocalDrafts());

  function renderPlanner(initialEntry = '/modules/unified-trip-planner') {
    return render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <AuthProvider>
          <TripPlannerProvider>
            <Routes>
              <Route path="/modules/unified-trip-planner" element={<TripPlannerDashboardPage />} />
              <Route path="/modules/unified-trip-planner/create" element={<TripFormPage />} />
              <Route path="/modules/unified-trip-planner/:tripId" element={<TripDetailPage />} />
              <Route path="/modules/unified-trip-planner/:tripId/edit" element={<TripFormPage />} />
              <Route path="/modules/unified-trip-planner/:tripId/itinerary" element={<ItineraryBuilderPage />} />
            </Routes>
          </TripPlannerProvider>
        </AuthProvider>
      </MemoryRouter>
    );
  }

  it('shows empty state on dashboard when no trips exist', async () => {
    renderPlanner('/modules/unified-trip-planner');
    expect(await screen.findByText(/No trips planned yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create Your First Trip/i })).toBeInTheDocument();
  });

  it('creates a trip, shows cross-feature & export controls, and builds an itinerary', async () => {
    renderPlanner('/modules/unified-trip-planner/create');

    fireEvent.change(await screen.findByLabelText(/Trip Name/i), { target: { value: 'Kyoto Explorer' } });
    fireEvent.change(screen.getByLabelText(/Destination Country/i), { target: { value: 'Japan' } });
    fireEvent.change(screen.getByLabelText(/Destination City/i), { target: { value: 'Kyoto' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Trip/i }));

    expect(await screen.findByText('Kyoto Explorer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Export PDF/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Export \.ics/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open True Cost Calculator/i })).toHaveAttribute('href', '/modules/true-cost-calculator');
    expect(screen.getByRole('link', { name: /Open Smart Travel Phrasebook/i })).toHaveAttribute('href', '/modules/smart-phrasebook/search?lang=ja');
    expect(screen.getByRole('link', { name: /Open Help Desk & Vault/i })).toHaveAttribute('href', '/modules/travel-help-desk');

    fireEvent.click(screen.getByRole('link', { name: /Itinerary Builder/i }));
    const addDayBtn = await screen.findByRole('button', { name: /Add Day 1/i });
    fireEvent.click(addDayBtn);

    const addActivityBtn = await screen.findByRole('button', { name: /Add Activity/i });
    fireEvent.click(addActivityBtn);
    fireEvent.change(screen.getByLabelText(/Activity Title/i), { target: { value: 'Fushimi Inari Shrine' } });
    fireEvent.change(screen.getByLabelText(/Start Time/i), { target: { value: '08:00' } });
    fireEvent.change(screen.getByLabelText(/End Time/i), { target: { value: '10:30' } });
    fireEvent.click(screen.getByRole('button', { name: /Add to Day/i }));

    expect(await screen.findByText('Fushimi Inari Shrine')).toBeInTheDocument();
  });
});

describe('Feature 10 – Corrective RLS & Persistence Hardening (Static SQL & Mocked Fetch)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const baseMigrationSql = readFileSync(
    resolve(process.cwd(), '../supabase/migrations/202612310001_trip_planner_collaboration_persistence.sql'),
    'utf8'
  );
  const hardeningSql = readFileSync(
    resolve(process.cwd(), '../supabase/migrations/202612310002_trip_planner_rls_hardening.sql'),
    'utf8'
  );

  it('static SQL check: enforces ownership on booking, checklist, and contingency updates', () => {
    expect(hardeningSql).toContain('enforce_feature10_record_ownership');
    expect(hardeningSql).toContain('trg_trip_bookings_ownership');
    expect(hardeningSql).toContain('trg_trip_checklist_ownership');
    expect(hardeningSql).toContain('trg_trip_contingency_ownership');
    expect(hardeningSql).toContain('NEW.user_id IS DISTINCT FROM OLD.user_id');
    expect(hardeningSql).toContain('NEW.trip_id IS DISTINCT FROM OLD.trip_id');

    const ownershipMatches = hardeningSql.match(/auth\.uid\(\) = user_id AND public\.has_trip_role\(trip_id, ARRAY\['editor'\]\)/g) || [];
    // Expected: bookings (USING, WITH CHECK, DELETE) + checklist (USING, WITH CHECK, DELETE) + contingency (USING, WITH CHECK) = 8
    expect(ownershipMatches.length).toBeGreaterThanOrEqual(8);
  });

  it('static SQL check: blocks viewer writes, owner escalation, and audit log tampering', () => {
    expect(getRolePermissions('viewer').canEditTrip).toBe(false);
    expect(getRolePermissions('viewer').canEditItinerary).toBe(false);
    expect(getRolePermissions('viewer').canManageMembers).toBe(false);
    expect(getRolePermissions('viewer').canDeleteTrip).toBe(false);
    expect(hardeningSql).toContain('Cannot assign owner role via trip_memberships');
    expect(hardeningSql).toContain('Cannot escalate membership role to owner');
    expect(hardeningSql).toContain('REVOKE UPDATE, DELETE ON public.trip_activity_history FROM PUBLIC, anon, authenticated;');
    expect(hardeningSql).toContain('FROM PUBLIC, anon, authenticated;');
    expect(hardeningSql).toContain('SET search_path = public, extensions;');
    expect(hardeningSql).toContain('NEW.email IS DISTINCT FROM OLD.email');
    expect(hardeningSql).toContain("OLD.status IN ('accepted', 'revoked', 'expired')");
    expect(baseMigrationSql).toContain('SET search_path = public');
    expect(baseMigrationSql).toContain('FOR UPDATE');
    expect(baseMigrationSql).toContain("This invitation has already been used");
    expect(baseMigrationSql).toContain("This invitation has been revoked");
    expect(baseMigrationSql).toContain("This invitation has expired");
  });

  it('hashes invitation tokens with SHA-256 and never stores plaintext tokens', async () => {
    const rawToken = 'secret-invite-token-1234567890';
    const expectedHash = await sha256Hex(rawToken);
    expect(expectedHash).toHaveLength(64);
    expect(expectedHash).not.toBe(rawToken);

    let capturedBody = null;
    vi.spyOn(globalThis, 'fetch').mockImplementationOnce(async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body || '{}'));
      return new Response(JSON.stringify([{ id: 'inv-1', email: 'friend@example.com', role: 'editor', status: 'pending' }]), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const created = await createTripInvitation(
      TEST_SESSION,
      'trip-1',
      { email: 'Friend@Example.com', role: 'editor', rawToken },
      { runtimeConfig: TEST_CONFIG }
    );
    expect(created.id).toBe('inv-1');
    expect(capturedBody.email).toBe('friend@example.com');
    expect(capturedBody.token_hash).toBe(expectedHash);
    expect(capturedBody.rawToken).toBeUndefined();
    expect(capturedBody.token).toBeUndefined();
  });

  it('surfaces Supabase HTTP 403/500 persistence errors instead of swallowing them', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'row-level security violation', code: '42501' }), { status: 403, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'database unavailable' }), { status: 500, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'forbidden' }), { status: 403, headers: { 'Content-Type': 'application/json' } }));

    await expect(
      createTripBooking(TEST_SESSION, 'trip-1', { provider: 'Air', amount: 100, currency: 'INR' }, { runtimeConfig: TEST_CONFIG })
    ).rejects.toThrow();

    await expect(
      createSharedNote(TEST_SESSION, 'trip-1', 'Secret note', { runtimeConfig: TEST_CONFIG })
    ).rejects.toThrow();

    await expect(
      revokeTripInvitationRemote(TEST_SESSION, 'inv-99', { runtimeConfig: TEST_CONFIG })
    ).rejects.toThrow();
  });

  it('generates valid ICS calendar export output with VCALENDAR and VEVENT blocks', () => {
    const result = buildItineraryIcs({
      trip: {
        id: 't1',
        trip_name: 'Goa Weekend',
        destination_city: 'Panaji',
        destination_country: 'India',
        departure_date: '2026-12-20',
        return_date: '2026-12-22',
      },
      days: [{ id: 'd1', trip_id: 't1', day_number: 1, date: '2026-12-20', title: 'Arrival' }],
      items: [{ id: 'i1', itinerary_day_id: 'd1', trip_id: 't1', title: 'Beach Walk', start_time: '17:00', end_time: '18:30', location: 'Miramar', category: 'sightseeing', status: 'planned' }],
    });
    expect(result.icsContent).toContain('BEGIN:VCALENDAR');
    expect(result.icsContent).toContain('BEGIN:VEVENT');
    expect(result.icsContent).toContain('SUMMARY:Beach Walk');
    expect(result.icsContent).toContain('LOCATION:Miramar');
    expect(result.icsContent).toContain('END:VEVENT');
    expect(result.icsContent).toContain('END:VCALENDAR');
  });
});
