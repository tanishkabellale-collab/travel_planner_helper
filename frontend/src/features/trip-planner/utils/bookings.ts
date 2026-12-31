export type BookingCategory =
  | 'flight'
  | 'hotel'
  | 'train'
  | 'bus'
  | 'restaurant'
  | 'activity'
  | 'other';

export type BookingStatus = 'planned' | 'pending' | 'confirmed' | 'cancelled' | 'completed';

export type PaymentStatus = 'planned' | 'pending' | 'paid' | 'refunded';

export interface TripBooking {
  id: string;
  category: BookingCategory;
  provider: string;
  confirmation_number?: string;
  booking_date?: string;
  travel_date?: string;
  amount: number;
  currency: string;
  payment_status: PaymentStatus;
  booking_status: BookingStatus;
  cancellation_deadline?: string | null;
  booking_url?: string | null;
  notes?: string;
}

export const BOOKING_CATEGORIES: Array<{ value: BookingCategory; label: string }> = [
  { value: 'flight', label: 'Flight' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'train', label: 'Train' },
  { value: 'bus', label: 'Bus' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'activity', label: 'Activity' },
  { value: 'other', label: 'Other' },
];

export const BOOKING_STATUS_LIST: Array<{ value: BookingStatus; label: string; variant: string }> = [
  { value: 'planned', label: 'Planned', variant: 'neutral' },
  { value: 'pending', label: 'Pending', variant: 'warning' },
  { value: 'confirmed', label: 'Confirmed', variant: 'success' },
  { value: 'cancelled', label: 'Cancelled', variant: 'danger' },
  { value: 'completed', label: 'Completed', variant: 'brand' },
];

export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  const s = String(raw || '').trim();
  if (!s) return true;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateBooking(input: Partial<TripBooking>): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!String(input.provider || '').trim()) {
    errors.provider = 'Provider or venue name is required.';
  }
  const amt = Number(input.amount ?? 0);
  if (!Number.isFinite(amt) || amt < 0) {
    errors.amount = 'Amount must be 0 or greater.';
  }
  if (!isSafeHttpUrl(input.booking_url)) {
    errors.bookingUrl = 'Booking URL must start with https:// or http://.';
  }
  return errors;
}

export function filterBookings(
  bookings: TripBooking[],
  { search = '', category = '', status = '' } = {}
): TripBooking[] {
  const q = search.trim().toLowerCase();
  return bookings.filter((b) => {
    if (category && b.category !== category) return false;
    if (status && b.booking_status !== status) return false;
    if (q) {
      return [b.provider, b.confirmation_number, b.category, b.notes]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    }
    return true;
  });
}

export function getUpcomingCancellationDeadlines(
  bookings: TripBooking[],
  todayIso: string = new Date().toISOString().slice(0, 10),
  withinDays = 14
): TripBooking[] {
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const limitMs = todayMs + withinDays * 86_400_000;
  return bookings
    .filter((b) => {
      if (b.booking_status === 'cancelled' || b.booking_status === 'completed') return false;
      if (!b.cancellation_deadline) return false;
      const dl = Date.parse(`${b.cancellation_deadline.slice(0, 10)}T00:00:00Z`);
      return Number.isFinite(dl) && dl >= todayMs && dl <= limitMs;
    })
    .sort((a, b) => String(a.cancellation_deadline).localeCompare(String(b.cancellation_deadline)));
}
