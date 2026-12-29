import { EXPENSE_SECTIONS, TRANSPORT_MODES, TRAVEL_STYLES } from './validators';

export const CALC_NAV_ITEMS = Object.freeze([
  { to: '/modules/true-cost-calculator', label: 'Overview', end: true },
  { to: '/modules/true-cost-calculator/configure', label: 'Trip Config' },
  { to: '/modules/true-cost-calculator/calculator', label: 'Calculator & Expenses' },
  { to: '/modules/true-cost-calculator/analytics', label: 'Analytics' },
  { to: '/modules/true-cost-calculator/trips', label: 'Saved Trips' },
  { to: '/modules/true-cost-calculator/reports', label: 'Reports' },
]);

export const TRAVEL_STYLE_OPTIONS = Object.freeze([
  { value: 'budget', label: 'Budget', description: 'Hostels, public transit, casual dining' },
  { value: 'standard', label: 'Standard', description: '3-star stays, mix of transit & dining' },
  { value: 'premium', label: 'Premium', description: '4-star stays, direct flights, guided tours' },
  { value: 'luxury', label: 'Luxury', description: '5-star properties, private transfers, concierge' },
]);

export const TRANSPORT_MODE_OPTIONS = Object.freeze([
  { value: 'flight', label: 'Flight', group: 'intercity' },
  { value: 'train', label: 'Train', group: 'intercity' },
  { value: 'bus', label: 'Bus / Coach', group: 'intercity' },
  { value: 'rental', label: 'Rental Vehicle', group: 'intercity' },
  { value: 'taxi', label: 'Local Taxi / Cab', group: 'local' },
  { value: 'public_transport', label: 'Local Public Transport', group: 'local' },
  { value: 'airport_transfer', label: 'Airport Transfer', group: 'local' },
]);

export const EXPENSE_SECTION_OPTIONS = Object.freeze([
  {
    value: 'food',
    label: 'Food & Daily Expenses',
    description: 'Breakfast, lunch, dinner, snacks, water, coffee, daily misc.',
  },
  {
    value: 'activities',
    label: 'Activities & Sightseeing',
    description: 'Entry tickets, museums, guided tours, excursions, shopping.',
  },
  {
    value: 'hidden',
    label: 'Hidden Costs Analyzer',
    description: 'FX fees, tourist taxes, booking platform fees, baggage & resort charges.',
  },
  {
    value: 'insurance',
    label: 'Travel Insurance',
    description: 'Medical cover, trip cancellation, baggage protection.',
  },
  {
    value: 'contingency',
    label: 'Emergency Contingency',
    description: 'Dedicated buffer for unexpected disruptions or medical needs.',
  },
  {
    value: 'other',
    label: 'Shopping, Connectivity & Other',
    description: 'Shopping, SIM cards, internet/Wi-Fi, laundry, tips, custom categories.',
  },
]);

export const CATEGORY_PRESETS_BY_SECTION = Object.freeze({
  food: ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Water', 'Coffee', 'Daily Misc'],
  activities: ['Sightseeing', 'Entry Tickets', 'Guided Tours', 'Shopping', 'SIM Card', 'Internet', 'Custom'],
  hidden: [
    'Foreign Transaction Fee',
    'Currency Conversion Spread',
    'Local Tourist Tax',
    'Booking Platform Charge',
    'Baggage Charge',
    'Resort Fee',
    'Cancellation Charge',
    'Custom Hidden Cost',
  ],
  insurance: ['Travel Insurance', 'Medical Coverage', 'Trip Protection'],
  contingency: ['Emergency Reserve', 'Medical Buffer', 'Rebooking Contingency'],
  other: ['Shopping', 'SIM Card', 'Internet / Wi-Fi', 'Laundry', 'Tips', 'Visa Fee', 'Custom Expense'],
});

export const HIDDEN_COST_TEMPLATES = Object.freeze([
  {
    title: 'Foreign transaction fee (card estimate)',
    section: 'hidden',
    category: 'Foreign Transaction Fee',
    unit_amount: 3,
    quantity: 1,
    charge_type: 'percentage',
    billing_cycle: 'one_time',
    pricing_scope: 'group',
    notes: 'Illustrative estimate: typical 3% international card surcharge. Edit to match your card.',
  },
  {
    title: 'Checked baggage fee estimate',
    section: 'hidden',
    category: 'Baggage Charge',
    unit_amount: 35,
    quantity: 1,
    charge_type: 'fixed',
    billing_cycle: 'one_time',
    pricing_scope: 'per_person',
    notes: 'Illustrative estimate: adjust per airline allowance.',
  },
  {
    title: 'Local municipal / tourist tax estimate',
    section: 'hidden',
    category: 'Local Tourist Tax',
    unit_amount: 5,
    quantity: 1,
    charge_type: 'fixed',
    billing_cycle: 'per_day',
    pricing_scope: 'per_person',
    notes: 'Illustrative estimate: city lodging or visitor levy per person/day.',
  },
  {
    title: 'Booking platform service charge estimate',
    section: 'hidden',
    category: 'Booking Platform Charge',
    unit_amount: 2.5,
    quantity: 1,
    charge_type: 'percentage',
    billing_cycle: 'one_time',
    pricing_scope: 'group',
    notes: 'Illustrative estimate: OTA convenience fee percentage.',
  },
]);

export const CATEGORY_VISUAL_META = Object.freeze({
  transportation: { barClass: 'bg-brand-600 dark:bg-brand-500', dotClass: 'bg-brand-600', colorHex: '#0d9488' },
  localTransportation: { barClass: 'bg-cyan-600 dark:bg-cyan-400', dotClass: 'bg-cyan-600', colorHex: '#0891b2' },
  accommodation: { barClass: 'bg-indigo-600 dark:bg-indigo-400', dotClass: 'bg-indigo-600', colorHex: '#4f46e5' },
  food: { barClass: 'bg-amber-500 dark:bg-amber-400', dotClass: 'bg-amber-500', colorHex: '#f59e0b' },
  activities: { barClass: 'bg-emerald-600 dark:bg-emerald-400', dotClass: 'bg-emerald-600', colorHex: '#059669' },
  shopping: { barClass: 'bg-violet-600 dark:bg-violet-400', dotClass: 'bg-violet-600', colorHex: '#7c3aed' },
  insurance: { barClass: 'bg-sky-600 dark:bg-sky-400', dotClass: 'bg-sky-600', colorHex: '#0284c7' },
  hiddenFees: { barClass: 'bg-rose-500 dark:bg-rose-400', dotClass: 'bg-rose-500', colorHex: '#f43f5e' },
  taxes: { barClass: 'bg-orange-500 dark:bg-orange-400', dotClass: 'bg-orange-500', colorHex: '#f97316' },
  other: { barClass: 'bg-slate-500 dark:bg-slate-400', dotClass: 'bg-slate-500', colorHex: '#64748b' },
  contingency: { barClass: 'bg-teal-800 dark:bg-teal-300', dotClass: 'bg-teal-800', colorHex: '#115e59' },
});

export function getDefaultTripDates() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 14));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 19));
  return {
    departure_date: start.toISOString().slice(0, 10),
    return_date: end.toISOString().slice(0, 10),
  };
}

export function createEmptyTripBundle(defaultCurrency = 'INR') {
  const dates = getDefaultTripDates();
  return {
    trip: {
      id: null,
      trip_name: '',
      origin_city: '',
      destination_country: '',
      destination_city: '',
      departure_date: dates.departure_date,
      return_date: dates.return_date,
      travellers_total: 1,
      adults_count: 1,
      children_count: 0,
      primary_currency: defaultCurrency,
      target_budget: 0,
      travel_style: 'standard',
      notes: '',
      cached_grand_total: null,
      totals_computed_at: null,
    },
    budgetSettings: {
      base_currency: defaultCurrency,
      target_currency: defaultCurrency,
      exchange_rate: 1,
      rate_source: 'manual',
      conversion_fee_pct: 1.5,
      currency_spread_pct: 2.0,
      contingency_pct: 10.0,
      warn_threshold_75: true,
      warn_threshold_90: true,
      applyFxFeesToTotal: false,
    },
    travellers: [],
    transports: [],
    accommodations: [],
    expenses: [],
  };
}

export { EXPENSE_SECTIONS, TRANSPORT_MODES, TRAVEL_STYLES };
