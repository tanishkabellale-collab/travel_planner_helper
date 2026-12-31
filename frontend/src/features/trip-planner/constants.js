export const TRIP_PLANNER_NAV_ITEMS = Object.freeze([
  { to: '/modules/unified-trip-planner', label: 'My Trips', end: true },
  { to: '/modules/unified-trip-planner/create', label: 'Create Trip' },
  { to: '/modules/unified-trip-planner/analytics', label: 'Analytics' },
]);

export const TRAVEL_INTERESTS = Object.freeze([
  { value: 'adventure', label: 'Adventure' },
  { value: 'culture', label: 'Culture' },
  { value: 'food', label: 'Food' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'nature', label: 'Nature' },
  { value: 'relaxation', label: 'Relaxation' },
  { value: 'sightseeing', label: 'Sightseeing' },
]);

export const ITINERARY_CATEGORIES = Object.freeze([
  { value: 'sightseeing', label: 'Sightseeing' },
  { value: 'food', label: 'Food' },
  { value: 'transport', label: 'Transport' },
  { value: 'accommodation', label: 'Accommodation' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'other', label: 'Other' },
]);

export const ITINERARY_STATUSES = Object.freeze([
  { value: 'planned', label: 'Planned', variant: 'neutral' },
  { value: 'in_progress', label: 'In progress', variant: 'brand' },
  { value: 'completed', label: 'Completed', variant: 'success' },
  { value: 'skipped', label: 'Skipped', variant: 'warning' },
]);

export const ITINERARY_STATUS_MAP = Object.freeze(
  Object.fromEntries(ITINERARY_STATUSES.map((s) => [s.value, s]))
);

export const TRIP_STATUS_META = Object.freeze({
  upcoming: { label: 'Upcoming', variant: 'brand' },
  ongoing: { label: 'Ongoing', variant: 'success' },
  completed: { label: 'Completed', variant: 'neutral' },
});
