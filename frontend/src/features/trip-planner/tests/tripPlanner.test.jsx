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
  detectTimeOverlaps,
  getTripLifecycleStatus,
  groupTripsByStatus,
  mapDestinationToLanguageHint,
  reorderItems,
  sortItineraryItems,
  sumItineraryEstimatedCost,
  validateItineraryDay,
  validateItineraryItem,
  validatePlannerTrip,
} from '../utils/tripPlannerUtils';
import {
  createItineraryDay,
  createItineraryItem,
  deleteItineraryItem,
  listItineraryDays,
} from '../services/tripPlannerService';
import { ValidationError } from '../../cost-calculator/services/supabaseRest';

const TEST_CONFIG = {
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-key',
  isSupabaseConfigured: true,
};
const TEST_SESSION = { accessToken: 'jwt-abc', user: { id: 'user-1', email: 'a@b.com' } };

describe('Feature 10 – Trip Planner Utilities & Validators', () => {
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
    expect(validateItineraryDay({ day_number: 2 })).toEqual({});

    expect(validateItineraryItem({ title: '', start_time: '12:00', end_time: '10:00', estimated_cost: -5 })).toMatchObject({
      title: expect.any(String),
      endTime: expect.any(String),
      estimatedCost: expect.any(String),
    });

    const items = [
      { id: '1', title: 'Museum', start_time: '09:00', end_time: '11:00', sort_order: 0, estimated_cost: 500 },
      { id: '2', title: 'Walk', start_time: '10:30', end_time: '12:00', sort_order: 1, estimated_cost: 250.5 },
    ];
    expect(detectTimeOverlaps(items)).toHaveLength(1);
    expect(sumItineraryEstimatedCost(items)).toBe(750.5);

    const moved = reorderItems(sortItineraryItems(items), 1, 'up');
    expect(moved.map((i) => i.id)).toEqual(['2', '1']);
    expect(moved.map((i) => i.sort_order)).toEqual([0, 1]);

    expect(mapDestinationToLanguageHint('Japan')?.code).toBe('ja');
    expect(mapDestinationToLanguageHint('Antarctica')).toBeNull();
  });
});

describe('Feature 10 – Itinerary Persistence Service', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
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
});

describe('Feature 10 – Trip Planner UI Flows', () => {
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

  it('creates a trip, shows cross-feature integration links, and builds an itinerary', async () => {
    renderPlanner('/modules/unified-trip-planner/create');

    fireEvent.change(await screen.findByLabelText(/Trip Name/i), { target: { value: 'Kyoto Explorer' } });
    fireEvent.change(screen.getByLabelText(/Destination Country/i), { target: { value: 'Japan' } });
    fireEvent.change(screen.getByLabelText(/Destination City/i), { target: { value: 'Kyoto' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Trip/i }));

    // Detail page with Feature 7, 8, 9, and reserved Feature 20 links
    expect(await screen.findByText('Kyoto Explorer')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open True Cost Calculator/i })).toHaveAttribute('href', '/modules/true-cost-calculator');
    expect(screen.getByRole('link', { name: /Open Smart Travel Phrasebook/i })).toHaveAttribute('href', '/modules/smart-phrasebook/search?lang=ja');
    expect(screen.getByRole('link', { name: /Local Price Intelligence/i })).toBeInTheDocument();
    expect(screen.getByText(/Emergency & Help Desk \(Feature 20\)/i)).toBeInTheDocument();

    // Open Itinerary Builder
    fireEvent.click(screen.getByRole('link', { name: /Itinerary Builder/i }));
    const addDayBtn = await screen.findByRole('button', { name: /Add Day 1/i });
    expect(addDayBtn).toBeInTheDocument();

    fireEvent.click(addDayBtn);
    expect(await screen.findByRole('button', { name: /Add Activity/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Add Activity/i }));
    fireEvent.change(screen.getByLabelText(/Activity Title/i), { target: { value: 'Fushimi Inari Shrine' } });
    fireEvent.change(screen.getByLabelText(/Start Time/i), { target: { value: '08:00' } });
    fireEvent.change(screen.getByLabelText(/End Time/i), { target: { value: '10:30' } });
    fireEvent.click(screen.getByRole('button', { name: /Add to Day/i }));

    expect(await screen.findByText('Fushimi Inari Shrine')).toBeInTheDocument();
  });
});
