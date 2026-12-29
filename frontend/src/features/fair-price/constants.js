export const FAIR_PRICE_NAV_ITEMS = Object.freeze([
  { to: '/modules/fair-price-guide', label: 'Overview & Checker', end: true },
  { to: '/modules/fair-price-guide/intelligence', label: 'Local Prices' },
  { to: '/modules/fair-price-guide/transport', label: 'Fare Estimator' },
  { to: '/modules/fair-price-guide/scams', label: 'Scam Alerts' },
  { to: '/modules/fair-price-guide/compare', label: 'Compare Quotes' },
  { to: '/modules/fair-price-guide/reports', label: 'Community Reports' },
]);

export const PRICE_CATEGORIES = Object.freeze([
  { value: 'taxi_cab', label: 'Taxi & Cab', tolerancePct: 12 },
  { value: 'auto_rickshaw', label: 'Auto-Rickshaw', tolerancePct: 15 },
  { value: 'public_transport', label: 'Public Transport', tolerancePct: 5 },
  { value: 'food_beverages', label: 'Food & Beverages', tolerancePct: 15 },
  { value: 'accommodation', label: 'Accommodation', tolerancePct: 20 },
  { value: 'tourist_attractions', label: 'Tourist Attractions', tolerancePct: 8 },
  { value: 'local_shopping', label: 'Local Shopping', tolerancePct: 20 },
  { value: 'guided_tours', label: 'Guided Tours', tolerancePct: 18 },
  { value: 'other', label: 'Other Services', tolerancePct: 15 },
]);

export const PRICE_CATEGORY_MAP = Object.freeze(
  Object.fromEntries(PRICE_CATEGORIES.map((c) => [c.value, c]))
);

export const TRANSPORT_TYPES = Object.freeze([
  { value: 'taxi', label: 'Taxi' },
  { value: 'auto_rickshaw', label: 'Auto-Rickshaw' },
  { value: 'public_transport', label: 'Public Transport' },
  { value: 'airport_transfer', label: 'Airport Transfer' },
  { value: 'private_transfer', label: 'Private Transfer' },
]);

export const SCAM_CATEGORIES = Object.freeze([
  { value: 'taxi_overcharging', label: 'Taxi Overcharging' },
  { value: 'fake_guides', label: 'Fake Guides' },
  { value: 'fake_tickets', label: 'Fake Ticket Sellers' },
  { value: 'restaurant_billing', label: 'Restaurant Bill Manipulation' },
  { value: 'shopping_overpricing', label: 'Shopping Overpricing' },
  { value: 'fake_accommodation', label: 'Fake Accommodation Listings' },
  { value: 'currency_exchange', label: 'Currency Exchange Fraud' },
  { value: 'unofficial_transport', label: 'Unofficial Transport Charges' },
  { value: 'other', label: 'Other' },
]);

export const SCAM_CATEGORY_MAP = Object.freeze(
  Object.fromEntries(SCAM_CATEGORIES.map((c) => [c.value, c]))
);

export const RISK_LEVEL_META = Object.freeze({
  low: { label: 'Low risk', variant: 'neutral' },
  medium: { label: 'Medium risk', variant: 'warning' },
  high: { label: 'High risk', variant: 'danger' },
  critical: { label: 'Critical risk', variant: 'danger' },
});

export const VERIFICATION_STATUS_META = Object.freeze({
  verified_report: { label: 'Verified report', variant: 'success' },
  general_awareness: { label: 'General awareness', variant: 'brand' },
  community_unverified: { label: 'Unverified community', variant: 'warning' },
});

export const SOURCE_TYPE_META = Object.freeze({
  official: { label: 'Official source', variant: 'success', isVerified: true },
  provider: { label: 'Provider-sourced', variant: 'brand', isVerified: true },
  curated: { label: 'Manually curated', variant: 'neutral', isVerified: true },
  community: { label: 'Community submitted', variant: 'warning', isVerified: false },
  demo: { label: 'DEMO DATA', variant: 'warning', isVerified: false },
  user_estimate: { label: 'User estimate', variant: 'neutral', isVerified: false },
});

export const ASSESSMENT_META = Object.freeze({
  below_typical: {
    label: 'Below typical range',
    variant: 'brand',
    description: 'Lower than the usual reference band. Double-check inclusions, safety, and legitimacy.',
  },
  fair_price: {
    label: 'Fair price',
    variant: 'success',
    description: 'Within the expected local reference range for this category.',
  },
  slightly_expensive: {
    label: 'Slightly expensive',
    variant: 'warning',
    description: 'Moderately above the typical price. May reflect peak hours, location, or comfort tier.',
  },
  potentially_overpriced: {
    label: 'Potentially overpriced',
    variant: 'danger',
    description: 'Noticeably above the reference ceiling. Consider verifying the rate or asking an alternative.',
  },
  significantly_overpriced: {
    label: 'Significantly overpriced',
    variant: 'danger',
    description: 'Well above the typical local benchmark. Strongly verify before paying.',
  },
  insufficient_data: {
    label: 'No matching benchmark',
    variant: 'neutral',
    description: 'No approved benchmark matches this selection yet. Treat the quote as unverified.',
  },
});

export const CONFIDENCE_META = Object.freeze({
  high: { label: 'High confidence', variant: 'success' },
  medium: { label: 'Medium confidence', variant: 'brand' },
  low: { label: 'Low confidence', variant: 'warning' },
});

/**
 * Clearly-labelled local DEMO fallback records used ONLY when Supabase is
 * unconfigured or tables have not yet been migrated. Always rendered with
 * explicit "DEMO DATA" badges — never presented as live verified market prices.
 */
export const DEMO_BENCHMARKS = Object.freeze([
  { id: 'demo-b-1', country: 'India', city: 'Mumbai', category: 'taxi_cab', item_name: 'Metered city taxi (5 km daytime)', unit: 'per ride', currency: 'INR', min_price: 110, typical_price: 145, max_price: 190, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'medium', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Illustrative daytime metered cab range.' },
  { id: 'demo-b-2', country: 'India', city: 'Mumbai', category: 'auto_rickshaw', item_name: 'Metered auto-rickshaw (3 km suburban)', unit: 'per ride', currency: 'INR', min_price: 40, typical_price: 58, max_price: 80, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'medium', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Illustrative suburban auto fare.' },
  { id: 'demo-b-3', country: 'India', city: 'Mumbai', category: 'public_transport', item_name: 'Local metro single journey', unit: 'per ticket', currency: 'INR', min_price: 10, typical_price: 30, max_price: 60, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'high', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Distance-based metro ticket band.' },
  { id: 'demo-b-4', country: 'India', city: 'Mumbai', category: 'food_beverages', item_name: 'Casual South Indian / thali meal', unit: 'per meal', currency: 'INR', min_price: 120, typical_price: 220, max_price: 380, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'medium', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Non-AC to casual AC eatery meal.' },
  { id: 'demo-b-5', country: 'India', city: 'Goa', category: 'taxi_cab', item_name: 'Airport to North Goa cab', unit: 'per ride', currency: 'INR', min_price: 1100, typical_price: 1500, max_price: 2100, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'medium', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Illustrative prepaid counter reference range.' },
  { id: 'demo-b-6', country: 'India', city: 'Jaipur', category: 'tourist_attractions', item_name: 'Heritage fort entry ticket (standard)', unit: 'per person', currency: 'INR', min_price: 100, typical_price: 250, max_price: 550, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'medium', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Verify official monument counters for nationality slabs.' },
  { id: 'demo-b-7', country: 'India', city: 'Jaipur', category: 'guided_tours', item_name: 'Half-day city heritage walking tour', unit: 'per group', currency: 'INR', min_price: 1200, typical_price: 1800, max_price: 2800, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'low', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Illustrative certified guide rate.' },
  { id: 'demo-b-8', country: 'Thailand', city: 'Bangkok', category: 'food_beverages', item_name: 'Street food pad thai / noodle bowl', unit: 'per meal', currency: 'THB', min_price: 50, typical_price: 80, max_price: 140, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'medium', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Local street stall meal price.' },
  { id: 'demo-b-9', country: 'Thailand', city: 'Bangkok', category: 'public_transport', item_name: 'BTS Skytrain / MRT single ride', unit: 'per ticket', currency: 'THB', min_price: 17, typical_price: 38, max_price: 62, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'high', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Urban rail zone range.' },
  { id: 'demo-b-10', country: 'Japan', city: 'Tokyo', category: 'food_beverages', item_name: 'Ramen / casual set meal', unit: 'per meal', currency: 'JPY', min_price: 850, typical_price: 1200, max_price: 1800, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'medium', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Everyday lunch/dinner bowl.' },
  { id: 'demo-b-11', country: 'Japan', city: 'Tokyo', category: 'public_transport', item_name: 'City metro ride (central wards)', unit: 'per ticket', currency: 'JPY', min_price: 180, typical_price: 250, max_price: 360, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'high', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: IC-card metro fare range.' },
  { id: 'demo-b-12', country: 'Singapore', city: 'Singapore', category: 'public_transport', item_name: 'MRT single adult ride', unit: 'per ticket', currency: 'SGD', min_price: 1.1, typical_price: 1.8, max_price: 2.6, source_type: 'demo', source_name: 'DEMO Benchmark Dataset', source_url: null, confidence: 'high', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', notes: 'DEMO DATA: Distance-based contactless transit fare.' },
]);

export const DEMO_FARE_RULES = Object.freeze([
  { id: 'demo-f-1', country: 'India', city: 'Mumbai', transport_type: 'taxi', rule_label: 'Standard Metered Taxi (DEMO)', currency: 'INR', base_fare: 28, base_distance_km: 1.5, per_km_rate: 18.66, per_minute_rate: 0, minimum_fare: 28, night_surcharge_pct: 25, waiting_rate_per_min: 1.5, range_variance_pct: 15, source_type: 'demo', source_name: 'DEMO Fare Schedule', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', assumptions: 'DEMO DATA: Illustrative base slab + per-km rate; night surcharge applies midnight–5 AM.' },
  { id: 'demo-f-2', country: 'India', city: 'Mumbai', transport_type: 'auto_rickshaw', rule_label: 'Suburban Auto-Rickshaw (DEMO)', currency: 'INR', base_fare: 23, base_distance_km: 1.5, per_km_rate: 15.33, per_minute_rate: 0, minimum_fare: 23, night_surcharge_pct: 25, waiting_rate_per_min: 1.0, range_variance_pct: 15, source_type: 'demo', source_name: 'DEMO Fare Schedule', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', assumptions: 'DEMO DATA: Illustrative suburban auto tariff; unavailable in South Mumbai.' },
  { id: 'demo-f-3', country: 'India', city: 'Delhi', transport_type: 'airport_transfer', rule_label: 'Prepaid Airport Taxi Estimate (DEMO)', currency: 'INR', base_fare: 350, base_distance_km: 5.0, per_km_rate: 22, per_minute_rate: 0, minimum_fare: 350, night_surcharge_pct: 25, waiting_rate_per_min: 2.0, range_variance_pct: 20, source_type: 'demo', source_name: 'DEMO Fare Schedule', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', assumptions: 'DEMO DATA: Illustrative prepaid counter baseline; tolls/parking excluded.' },
  { id: 'demo-f-4', country: 'Thailand', city: 'Bangkok', transport_type: 'taxi', rule_label: 'Metered Taxi Baseline (DEMO)', currency: 'THB', base_fare: 35, base_distance_km: 1.0, per_km_rate: 6.5, per_minute_rate: 2.0, minimum_fare: 35, night_surcharge_pct: 0, waiting_rate_per_min: 2.0, range_variance_pct: 15, source_type: 'demo', source_name: 'DEMO Fare Schedule', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', assumptions: 'DEMO DATA: Illustrative meter estimate; expressway tolls are extra.' },
  { id: 'demo-f-5', country: 'Japan', city: 'Tokyo', transport_type: 'taxi', rule_label: 'Central Tokyo Taxi Baseline (DEMO)', currency: 'JPY', base_fare: 500, base_distance_km: 1.05, per_km_rate: 420, per_minute_rate: 0, minimum_fare: 500, night_surcharge_pct: 20, waiting_rate_per_min: 95, range_variance_pct: 15, source_type: 'demo', source_name: 'DEMO Fare Schedule', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', assumptions: 'DEMO DATA: Illustrative meter tariff; late-night surcharge typically 20%.' },
  { id: 'demo-f-6', country: 'Singapore', city: 'Singapore', transport_type: 'taxi', rule_label: 'Standard City Taxi Baseline (DEMO)', currency: 'SGD', base_fare: 4.4, base_distance_km: 1.0, per_km_rate: 0.65, per_minute_rate: 0.25, minimum_fare: 4.4, night_surcharge_pct: 50, waiting_rate_per_min: 0.25, range_variance_pct: 18, source_type: 'demo', source_name: 'DEMO Fare Schedule', is_approved: true, is_demo: true, last_verified_at: '2026-12-01T00:00:00Z', assumptions: 'DEMO DATA: Illustrative baseline; ERP tolls and airport surcharges excluded.' },
]);

export const DEMO_SCAM_GUIDES = Object.freeze([
  {
    id: 'demo-s-1', country: 'India', city: 'All Cities', category: 'taxi_overcharging',
    title: 'Broken Meter / Fixed-Rate Airport Taxi Pressure',
    summary: 'Drivers claim the meter is broken or insist on inflated flat fares for arrivals unfamiliar with local rates.',
    how_it_works: 'Outside terminals and stations, unlicensed touts intercept tired travellers and quote 2–4× the normal metered or prepaid counter fare.',
    warning_signs: ['Driver refuses to turn on the meter', 'Approaches you inside arrivals instead of the official queue', 'Claims roadblocks require a sudden route surcharge'],
    how_to_avoid: ['Use official prepaid taxi booths or app-based bookings', 'Check the expected fair price range before boarding', 'Confirm whether tolls are included before departure'],
    what_to_do: ['Do not escalate confrontation; pay only agreed amount if safe', 'Note the vehicle number and report to local tourist police'],
    risk_level: 'high', verification_status: 'general_awareness', source_name: 'Curated Traveller Safety Awareness (DEMO)', is_approved: true, is_demo: true, last_reviewed_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'demo-s-2', country: 'India', city: 'Jaipur', category: 'fake_tickets',
    title: 'Closed-Monument / Unofficial Ticket Counter Redirect',
    summary: 'Touts claim a major landmark is closed and redirect visitors to an overpriced private shop or fake desk.',
    how_it_works: 'A friendly stranger offers an alternative entrance, leading to high-commission emporiums or inflated unofficial tickets.',
    warning_signs: ['Insists main gate is closed during normal hours', 'Tickets lack official stamps or QR verification', 'Pressure to visit a gem or textile showroom first'],
    how_to_avoid: ['Walk directly to the official monument ticket booth', 'Buy passes from official tourism portals'],
    what_to_do: ['Decline politely and return to the official entrance', 'Report fake sellers to site security'],
    risk_level: 'medium', verification_status: 'general_awareness', source_name: 'Curated Traveller Safety Awareness (DEMO)', is_approved: true, is_demo: true, last_reviewed_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'demo-s-3', country: 'Thailand', city: 'Bangkok', category: 'unofficial_transport',
    title: 'Low-Cost Tuk-Tuk Sightseeing Loop (Commission Stops)',
    summary: 'Unusually cheap city tour rides designed to route visitors through high-commission shops.',
    how_it_works: 'Drivers collect fuel coupons or commissions from jewelry/tailor shops using high-pressure sales tactics.',
    warning_signs: ['Unbelievably low flat fare for multiple stops', 'Claims a major temple is closed until afternoon', 'Unplanned stops at suit or gem stores'],
    how_to_avoid: ['Use metered taxis, BTS/MRT rail, or agreed point-to-point fares', 'Politely decline extra stops'],
    what_to_do: ['Leave any high-pressure store immediately without paying', 'Pay only the originally agreed fare if exiting early'],
    risk_level: 'medium', verification_status: 'general_awareness', source_name: 'Curated Traveller Safety Awareness (DEMO)', is_approved: true, is_demo: true, last_reviewed_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'demo-s-4', country: 'Global', city: 'All Cities', category: 'currency_exchange',
    title: 'Zero-Commission Exchange Booth Hidden Spread',
    summary: 'Kiosks advertise zero commission while applying rates 8–15% worse than the reference rate.',
    how_it_works: 'Margin is hidden inside a skewed buy/sell spread rather than listed as an explicit fee.',
    warning_signs: ['Prominent "0% commission" signs without clear rate board', 'No receipt before handing over cash'],
    how_to_avoid: ['Compare the quoted rate against your reference rate first', 'Confirm the exact net amount you will receive before swapping'],
    what_to_do: ['Stop before signing if the payout looks wrong', 'Request a printed receipt for disputes'],
    risk_level: 'high', verification_status: 'general_awareness', source_name: 'Curated Traveller Safety Awareness (DEMO)', is_approved: true, is_demo: true, last_reviewed_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'demo-s-5', country: 'Global', city: 'All Cities', category: 'restaurant_billing',
    title: 'Unlisted Menu Pricing & Surprise Service Charges',
    summary: 'Restaurants omit printed prices or add unannounced cover or service fees to the final bill.',
    how_it_works: 'Handwritten or bundled totals rely on embarrassment to prevent tourists from questioning surprise add-ons.',
    warning_signs: ['Menu lacks prices or lists "market price" for standard items', 'Non-itemized handwritten totals'],
    how_to_avoid: ['Ask for a menu with printed prices', 'Confirm total cost before ordering specials'],
    what_to_do: ['Request an itemized bill before paying', 'Photograph menu and bill if disputing'],
    risk_level: 'medium', verification_status: 'general_awareness', source_name: 'Curated Traveller Safety Awareness (DEMO)', is_approved: true, is_demo: true, last_reviewed_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'demo-s-6', country: 'Global', city: 'All Cities', category: 'fake_accommodation',
    title: 'Off-Platform Deposit Request for Listings',
    summary: 'Fraudulent hosts ask for direct bank transfers or wires outside the booking platform.',
    how_it_works: 'Once funds are sent off-platform, the listing disappears and buyer protection cannot apply.',
    warning_signs: ['Host asks to cancel platform booking for a discount', 'Urgent wire deadline pressure'],
    how_to_avoid: ['Keep all payments inside verified booking platforms', 'Cross-check photos and street address'],
    what_to_do: ['Contact your bank immediately to dispute', 'Report listing to the platform'],
    risk_level: 'critical', verification_status: 'general_awareness', source_name: 'Curated Traveller Safety Awareness (DEMO)', is_approved: true, is_demo: true, last_reviewed_at: '2026-12-01T00:00:00Z',
  },
]);
