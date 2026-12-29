-- ============================================================================
-- Feature 8: Fair Price Guide — Curated & Demo Seed Data
--
-- IMPORTANT:
--   - All rows are explicitly marked source_type = 'demo' and is_demo = TRUE.
--   - These are illustrative reference ranges for demonstrating the Fair Price
--     Guide, Transport Fare Estimator, and Scam Intelligence modules.
--   - Do NOT present demo records as verified live market prices.
--   - Safe to execute repeatedly (idempotent ON CONFLICT upserts).
-- ============================================================================

INSERT INTO public.fair_price_benchmarks (
  country, city, category, item_name, unit, currency,
  min_price, typical_price, max_price,
  source_type, source_name, source_url, confidence,
  is_approved, is_demo, notes
)
VALUES
  ('India', 'Mumbai', 'taxi_cab', 'Metered city taxi (5 km daytime)', 'per ride', 'INR', 110, 145, 190, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative daytime metered cab range; traffic waiting adds extra.'),
  ('India', 'Mumbai', 'auto_rickshaw', 'Metered auto-rickshaw (3 km suburban)', 'per ride', 'INR', 40, 58, 80, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative suburban auto fare; autos are not permitted in South Mumbai.'),
  ('India', 'Mumbai', 'public_transport', 'Local metro single journey', 'per ticket', 'INR', 10, 30, 60, 'demo', 'DEMO Benchmark Dataset', NULL, 'high', TRUE, TRUE, 'DEMO DATA: Illustrative distance-based metro ticket band.'),
  ('India', 'Mumbai', 'food_beverages', 'Casual South Indian / thali meal', 'per meal', 'INR', 120, 220, 380, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative non-AC to casual AC eatery meal.'),
  ('India', 'Mumbai', 'accommodation', 'Mid-range 3-star hotel room', 'per night', 'INR', 3200, 4800, 7500, 'demo', 'DEMO Benchmark Dataset', NULL, 'low', TRUE, TRUE, 'DEMO DATA: Illustrative baseline; fluctuates heavily by season and neighborhood.'),
  ('India', 'Goa', 'taxi_cab', 'Airport to North Goa cab', 'per ride', 'INR', 1100, 1500, 2100, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative prepaid counter reference range.'),
  ('India', 'Goa', 'food_beverages', 'Beach shack meal with drink', 'per meal', 'INR', 350, 600, 950, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative tourist-area casual dining range.'),
  ('India', 'Jaipur', 'auto_rickshaw', 'Old city short hop (3 km)', 'per ride', 'INR', 50, 80, 120, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative negotiated fare; confirm price before boarding.'),
  ('India', 'Jaipur', 'tourist_attractions', 'Heritage fort entry ticket (standard)', 'per person', 'INR', 100, 250, 550, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative ticket range; verify official monument counters for nationality slabs.'),
  ('India', 'Jaipur', 'guided_tours', 'Half-day city heritage walking tour', 'per group', 'INR', 1200, 1800, 2800, 'demo', 'DEMO Benchmark Dataset', NULL, 'low', TRUE, TRUE, 'DEMO DATA: Illustrative certified guide rate for a half-day tour.'),
  ('India', 'Delhi', 'public_transport', 'Airport Express Metro to city center', 'per ticket', 'INR', 50, 60, 75, 'demo', 'DEMO Benchmark Dataset', NULL, 'high', TRUE, TRUE, 'DEMO DATA: Illustrative Airport Express single-ride fare range.'),
  ('India', 'Delhi', 'local_shopping', 'Cotton kurta / souvenir craft', 'per item', 'INR', 450, 800, 1500, 'demo', 'DEMO Benchmark Dataset', NULL, 'low', TRUE, TRUE, 'DEMO DATA: Illustrative local bazaar benchmark; quality varies widely.'),
  ('Thailand', 'Bangkok', 'public_transport', 'BTS Skytrain / MRT single ride', 'per ticket', 'THB', 17, 38, 62, 'demo', 'DEMO Benchmark Dataset', NULL, 'high', TRUE, TRUE, 'DEMO DATA: Illustrative urban rail range based on zones.'),
  ('Thailand', 'Bangkok', 'food_beverages', 'Street food pad thai / noodle bowl', 'per meal', 'THB', 50, 80, 140, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative local street stall meal price.'),
  ('Thailand', 'Bangkok', 'taxi_cab', 'Metered city taxi (8 km)', 'per ride', 'THB', 85, 130, 190, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative metered fare excluding expressway tolls.'),
  ('Japan', 'Tokyo', 'public_transport', 'City metro ride (within central wards)', 'per ticket', 'JPY', 180, 250, 360, 'demo', 'DEMO Benchmark Dataset', NULL, 'high', TRUE, TRUE, 'DEMO DATA: Illustrative IC-card metro fare range.'),
  ('Japan', 'Tokyo', 'food_beverages', 'Ramen / casual set meal', 'per meal', 'JPY', 850, 1200, 1800, 'demo', 'DEMO Benchmark Dataset', NULL, 'medium', TRUE, TRUE, 'DEMO DATA: Illustrative everyday lunch/dinner bowl.'),
  ('Singapore', 'Singapore', 'public_transport', 'MRT single adult ride', 'per ticket', 'SGD', 1.1, 1.8, 2.6, 'demo', 'DEMO Benchmark Dataset', NULL, 'high', TRUE, TRUE, 'DEMO DATA: Illustrative distance-based contactless transit fare.')
ON CONFLICT (country, city, category, item_name, unit, currency, source_type) DO UPDATE SET
  min_price = EXCLUDED.min_price,
  typical_price = EXCLUDED.typical_price,
  max_price = EXCLUDED.max_price,
  confidence = EXCLUDED.confidence,
  is_approved = EXCLUDED.is_approved,
  is_demo = EXCLUDED.is_demo,
  notes = EXCLUDED.notes;

INSERT INTO public.transport_fare_rules (
  country, city, transport_type, rule_label, currency,
  base_fare, base_distance_km, per_km_rate, per_minute_rate, minimum_fare,
  night_surcharge_pct, waiting_rate_per_min, range_variance_pct,
  source_type, source_name, source_url, is_approved, is_demo, assumptions
)
VALUES
  ('India', 'Mumbai', 'taxi', 'Standard Metered Taxi (DEMO)', 'INR', 28, 1.5, 18.66, 0, 28, 25, 1.5, 15, 'demo', 'DEMO Fare Schedule', NULL, TRUE, TRUE, 'DEMO DATA: Illustrative base slab + per-km rate; night surcharge applies midnight–5 AM.'),
  ('India', 'Mumbai', 'auto_rickshaw', 'Suburban Auto-Rickshaw (DEMO)', 'INR', 23, 1.5, 15.33, 0, 23, 25, 1.0, 15, 'demo', 'DEMO Fare Schedule', NULL, TRUE, TRUE, 'DEMO DATA: Illustrative suburban auto tariff; unavailable in South Mumbai.'),
  ('India', 'Delhi', 'auto_rickshaw', 'City Auto-Rickshaw (DEMO)', 'INR', 30, 1.5, 11.0, 0, 30, 25, 0.75, 15, 'demo', 'DEMO Fare Schedule', NULL, TRUE, TRUE, 'DEMO DATA: Illustrative metered auto estimate before traffic wait charges.'),
  ('India', 'Delhi', 'airport_transfer', 'Prepaid Airport Taxi Estimate (DEMO)', 'INR', 350, 5.0, 22.0, 0, 350, 25, 2.0, 20, 'demo', 'DEMO Fare Schedule', NULL, TRUE, TRUE, 'DEMO DATA: Illustrative prepaid counter baseline; tolls/parking excluded.'),
  ('India', 'Jaipur', 'auto_rickshaw', 'City Auto Estimate (DEMO)', 'INR', 30, 1.0, 14.0, 0, 30, 20, 1.0, 20, 'demo', 'DEMO Fare Schedule', NULL, TRUE, TRUE, 'DEMO DATA: Illustrative baseline where meters are rarely enforced.'),
  ('Thailand', 'Bangkok', 'taxi', 'Metered Taxi Baseline (DEMO)', 'THB', 35, 1.0, 6.5, 2.0, 35, 0, 2.0, 15, 'demo', 'DEMO Fare Schedule', NULL, TRUE, TRUE, 'DEMO DATA: Illustrative meter estimate; expressway tolls are extra.'),
  ('Japan', 'Tokyo', 'taxi', 'Central Tokyo Taxi Baseline (DEMO)', 'JPY', 500, 1.05, 420, 0, 500, 20, 95, 15, 'demo', 'DEMO Fare Schedule', NULL, TRUE, TRUE, 'DEMO DATA: Illustrative flagged meter tariff; late-night surcharge typically 20%.'),
  ('Singapore', 'Singapore', 'taxi', 'Standard City Taxi Baseline (DEMO)', 'SGD', 4.4, 1.0, 0.65, 0.25, 4.4, 50, 0.25, 18, 'demo', 'DEMO Fare Schedule', NULL, TRUE, TRUE, 'DEMO DATA: Illustrative baseline; ERP tolls and airport surcharges not included.')
ON CONFLICT (country, city, transport_type, rule_label) DO UPDATE SET
  base_fare = EXCLUDED.base_fare,
  per_km_rate = EXCLUDED.per_km_rate,
  night_surcharge_pct = EXCLUDED.night_surcharge_pct,
  is_approved = EXCLUDED.is_approved,
  is_demo = EXCLUDED.is_demo,
  assumptions = EXCLUDED.assumptions;

INSERT INTO public.tourist_scam_guides (
  country, city, category, title, summary, how_it_works,
  warning_signs, how_to_avoid, what_to_do,
  risk_level, verification_status, source_name, source_url, is_approved, is_demo
)
VALUES
  (
    'India', 'All Cities', 'taxi_overcharging',
    'Broken Meter / Fixed-Rate Airport Taxi Pressure',
    'Drivers claim the meter is broken or insist on inflated flat fares for arrivals unfamiliar with local rates.',
    'Outside terminals and stations, unlicensed touts intercept tired travellers and quote 2–4× the normal metered or prepaid counter fare.',
    ARRAY['Driver refuses to turn on the meter', 'Approaches you inside the arrivals curb instead of the official queue', 'Claims roadblocks require a sudden route surcharge'],
    ARRAY['Use official prepaid taxi booths or app-based bookings', 'Check the expected fair price range before boarding', 'Confirm whether tolls are included before departure'],
    ARRAY['Do not escalate confrontation; pay only agreed amount if safe', 'Note the vehicle registration number and report to local tourist police', 'Keep receipts for dispute or insurance logs'],
    'high', 'general_awareness', 'Curated Traveller Safety Awareness (DEMO)', NULL, TRUE, TRUE
  ),
  (
    'India', 'Jaipur', 'fake_tickets',
    'Closed-Monument / Unofficial Ticket Counter Redirect',
    'Touts claim a major landmark is closed for cleaning or a festival and redirect visitors to an overpriced private shop or fake desk.',
    'A friendly stranger offers to show an alternative viewpoint or special entrance, leading to high-commission emporiums or inflated tickets.',
    ARRAY['Stranger insists the main gate is closed during normal hours', 'Tickets lack official monument stamps or QR verification', 'Strong pressure to visit a nearby gem or textile showroom first'],
    ARRAY['Walk directly to the official monument ticket booth', 'Buy passes on official government tourism portals', 'Verify opening hours independently'],
    ARRAY['Decline politely and return to the official entrance', 'Report fake ticket sellers to site security or tourist helpline'],
    'medium', 'general_awareness', 'Curated Traveller Safety Awareness (DEMO)', NULL, TRUE, TRUE
  ),
  (
    'Thailand', 'Bangkok', 'unofficial_transport',
    'Low-Cost Tuk-Tuk Sightseeing Loop (Commission Stops)',
    'Drivers offer an unusually cheap city tour in exchange for stopping at jewelry, tailor, or tour shops.',
    'While the ride itself is cheap, drivers collect fuel coupons or high commissions from shops using pressure sales tactics.',
    ARRAY['Unbelievably low flat fare (e.g., 20 THB for multiple stops)', 'Insistence that a famous temple is closed until afternoon', 'Unplanned stops at suit or gem stores'],
    ARRAY['Use metered taxis, BTS/MRT rail, or agreed point-to-point fares', 'Politely decline extra stops'],
    ARRAY['Leave any high-pressure store immediately without paying', 'Pay only the originally agreed fare if exiting early'],
    'medium', 'general_awareness', 'Curated Traveller Safety Awareness (DEMO)', NULL, TRUE, TRUE
  ),
  (
    'Global', 'All Cities', 'currency_exchange',
    'Zero-Commission Exchange Booth Hidden Spread',
    'Exchange kiosks advertise zero commission while offering rates 8–15% worse than the reference rate.',
    'The margin is hidden inside a skewed buy/sell spread rather than listed as an explicit fee, often paired with unclear minimum-fee fine print.',
    ARRAY['Prominent "0% commission" signs with no clear buy/sell rate board', 'No receipt provided before handing over cash', 'Unusual denominations or fast bill-counting distractions'],
    ARRAY['Compare the quoted rate against your reference rate before swapping', 'Ask for the exact total you will receive in local currency first', 'Count cash carefully before stepping away'],
    ARRAY['Stop the transaction before signing if the amount is wrong', 'Request a printed receipt and contact local consumer protection if defrauded'],
    'high', 'general_awareness', 'Curated Traveller Safety Awareness (DEMO)', NULL, TRUE, TRUE
  ),
  (
    'Global', 'All Cities', 'restaurant_billing',
    'Unlisted Menu Pricing & Surprise Service Charges',
    'Restaurants serve items without printed prices or add unannounced cover, bread, music, or service fees to the final bill.',
    'Bills arrive bundled without itemized rates, relying on tourist embarrassment to avoid questioning unexpected add-ons.',
    ARRAY['Menu lacks prices or shows "market price" for standard items', 'Verbal specials pushed without stating cost', 'Handwritten total without itemized lines'],
    ARRAY['Always ask for a menu with printed prices', 'Confirm total cost of "market price" items before ordering', 'Check for posted service charge or tax notes'],
    ARRAY['Politely request an itemized bill before paying', 'Photograph the menu and bill if disputing an obvious error'],
    'medium', 'general_awareness', 'Curated Traveller Safety Awareness (DEMO)', NULL, TRUE, TRUE
  ),
  (
    'Global', 'All Cities', 'fake_accommodation',
    'Off-Platform Deposit Request for Too-Good-To-Be-True Stays',
    'Fraudulent listings request direct bank transfers, wire payments, or gift cards outside the booking platform.',
    'Once money is sent off-platform, the listing vanishes and platform buyer protection does not apply.',
    ARRAY['Host asks to cancel platform booking and pay directly for a discount', 'Listing price is far below nearby neighborhood benchmarks', 'Urgent deadline pressure to wire a deposit immediately'],
    ARRAY['Keep all communication and payments inside verified booking platforms', 'Cross-check photos and neighborhood location'],
    ARRAY['Contact your bank/card issuer immediately to dispute the charge', 'Report the listing to the platform and local cybercrime desk'],
    'critical', 'general_awareness', 'Curated Traveller Safety Awareness (DEMO)', NULL, TRUE, TRUE
  ),
  (
    'Global', 'All Cities', 'fake_guides',
    'Unsolicited "Friendly Local" Tour Guide Fee Demand',
    'An unbooked stranger accompanies you through a landmark sharing trivia, then demands a steep guiding fee at the end.',
    'Because no rate was agreed upfront, the individual uses social pressure or claims official status to demand high cash payment.',
    ARRAY['No visible official guide badge or license ID', 'Avoids answering whether they are offering paid guiding', 'Follows you persistently after polite refusals'],
    ARRAY['Use licensed guides booked at official visitor desks', 'Say "No thank you" firmly if unsolicited assistance begins'],
    ARRAY['Walk toward official security or a busy public area', 'Do not hand over large bills under intimidation'],
    'low', 'general_awareness', 'Curated Traveller Safety Awareness (DEMO)', NULL, TRUE, TRUE
  ),
  (
    'Global', 'All Cities', 'shopping_overpricing',
    'No-Tag Tourist Pricing at Souvenir Markets',
    'Items without price tags are quoted steeply higher to tourists based on perceived willingness to pay.',
    'Sellers open with an anchored price 2–5× above local benchmarks and frame a modest drop as a "special discount."',
    ARRAY['No visible price labels on merchandise', 'Claims item is a rare antique without verifiable certificate', 'High-pressure group tactics from nearby stalls'],
    ARRAY['Compare against local price benchmarks before negotiating', 'Decide your walk-away price before asking', 'Shop at fixed-price cooperatives for expensive items'],
    ARRAY['Walk away calmly if the price does not feel fair', 'Ask for authenticity certificates on high-value goods'],
    'low', 'general_awareness', 'Curated Traveller Safety Awareness (DEMO)', NULL, TRUE, TRUE
  )
ON CONFLICT (country, city, title) DO UPDATE SET
  summary = EXCLUDED.summary,
  how_it_works = EXCLUDED.how_it_works,
  warning_signs = EXCLUDED.warning_signs,
  how_to_avoid = EXCLUDED.how_to_avoid,
  what_to_do = EXCLUDED.what_to_do,
  risk_level = EXCLUDED.risk_level,
  is_approved = EXCLUDED.is_approved,
  is_demo = EXCLUDED.is_demo;
