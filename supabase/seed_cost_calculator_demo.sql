-- ============================================================================
-- Feature 7: True Cost Calculator — Seeded Demonstration Currencies & 20 Demo Scenarios
-- IMPORTANT:
-- 1. All exchange rates below are explicitly marked rate_source = 'seeded_demo'
--    and is_demo = TRUE. They are illustrative baseline figures, NOT live FX feeds.
-- 2. All 20 demonstration expense records live in `public.cost_demo_scenarios`
--    with demo_label = 'DEMO DATA' and is_demo = TRUE, completely separate from
--    user-owned `travel_trips` / `trip_expenses` tables.
-- 3. Safe to execute repeatedly (idempotent ON CONFLICT upserts; never touches user data).
-- ============================================================================

INSERT INTO public.currency_rates (
  code, name, symbol, decimal_places, rate_to_usd, default_spread_pct, rate_source, is_demo
)
VALUES
  ('USD', 'US Dollar', '$', 2, 1.00000000, 1.50, 'seeded_demo', TRUE),
  ('INR', 'Indian Rupee', '₹', 2, 0.01190000, 2.50, 'seeded_demo', TRUE),
  ('EUR', 'Euro', '€', 2, 1.08000000, 1.80, 'seeded_demo', TRUE),
  ('GBP', 'British Pound', '£', 2, 1.27000000, 1.80, 'seeded_demo', TRUE),
  ('JPY', 'Japanese Yen', '¥', 0, 0.00650000, 2.20, 'seeded_demo', TRUE),
  ('AED', 'UAE Dirham', 'AED', 2, 0.27230000, 2.00, 'seeded_demo', TRUE),
  ('SGD', 'Singapore Dollar', 'S$', 2, 0.74500000, 1.80, 'seeded_demo', TRUE),
  ('THB', 'Thai Baht', '฿', 2, 0.02900000, 2.50, 'seeded_demo', TRUE),
  ('AUD', 'Australian Dollar', 'A$', 2, 0.65000000, 2.00, 'seeded_demo', TRUE),
  ('CAD', 'Canadian Dollar', 'C$', 2, 0.72000000, 2.00, 'seeded_demo', TRUE),
  ('CHF', 'Swiss Franc', 'CHF', 2, 1.13000000, 1.80, 'seeded_demo', TRUE),
  ('MYR', 'Malaysian Ringgit', 'RM', 2, 0.22500000, 2.40, 'seeded_demo', TRUE),
  ('IDR', 'Indonesian Rupiah', 'Rp', 2, 0.00006300, 2.80, 'seeded_demo', TRUE),
  ('NPR', 'Nepalese Rupee', 'Rs', 2, 0.00745000, 2.50, 'seeded_demo', TRUE),
  ('LKR', 'Sri Lankan Rupee', 'LKR', 2, 0.00335000, 2.60, 'seeded_demo', TRUE),
  ('CNY', 'Chinese Yuan', '¥', 2, 0.13800000, 2.20, 'seeded_demo', TRUE),
  ('KRW', 'South Korean Won', '₩', 0, 0.00072000, 2.40, 'seeded_demo', TRUE),
  ('VND', 'Vietnamese Dong', '₫', 0, 0.00003950, 2.80, 'seeded_demo', TRUE),
  ('BDT', 'Bangladeshi Taka', '৳', 2, 0.00835000, 2.80, 'seeded_demo', TRUE),
  ('SAR', 'Saudi Riyal', 'SAR', 2, 0.26660000, 2.00, 'seeded_demo', TRUE)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  symbol = EXCLUDED.symbol,
  decimal_places = EXCLUDED.decimal_places,
  rate_to_usd = EXCLUDED.rate_to_usd,
  default_spread_pct = EXCLUDED.default_spread_pct,
  rate_source = EXCLUDED.rate_source,
  is_demo = EXCLUDED.is_demo
WHERE public.currency_rates.rate_source = 'seeded_demo';

-- ----------------------------------------------------------------------------
-- Exactly 20 realistic demonstration expense scenarios (DEMO DATA)
-- ----------------------------------------------------------------------------
INSERT INTO public.cost_demo_scenarios (
  scenario_number, name, category, destination, currency, unit_amount, quantity, total_amount, explanation, is_demo, demo_label
)
VALUES
  (1,  'Mumbai to Goa — flight (DEMO DATA)',                  'transportation',       'Goa, India',        'INR', 4850.0000,  2.00, 9700.0000,   'DEMO DATA: Illustrative round-trip economy airfare per passenger including base fare and airport fees.', TRUE, 'DEMO DATA'),
  (2,  'Pune to Mumbai — train (DEMO DATA)',                  'transportation',       'Mumbai, India',     'INR', 560.0000,   2.00, 1120.0000,   'DEMO DATA: Illustrative intercity express rail seat estimate for two passengers.', TRUE, 'DEMO DATA'),
  (3,  'Delhi to Jaipur — bus (DEMO DATA)',                   'transportation',       'Jaipur, India',     'INR', 750.0000,   2.00, 1500.0000,   'DEMO DATA: Illustrative AC coach highway bus ticket for two travellers.', TRUE, 'DEMO DATA'),
  (4,  'Mumbai to Dubai — international flight (DEMO DATA)',  'transportation',       'Dubai, UAE',        'INR', 24500.0000, 2.00, 49000.0000,  'DEMO DATA: Illustrative international round-trip flight estimate excluding optional seat upgrades.', TRUE, 'DEMO DATA'),
  (5,  'Pune to Bangkok — international flight (DEMO DATA)',  'transportation',       'Bangkok, Thailand', 'INR', 26800.0000, 1.00, 26800.0000,  'DEMO DATA: Illustrative one-traveller international flight estimate including standard cabin baggage.', TRUE, 'DEMO DATA'),
  (6,  'Goa hotel accommodation (DEMO DATA)',                 'accommodation',        'Goa, India',        'INR', 4200.0000,  3.00, 12600.0000,  'DEMO DATA: Illustrative 3-night standard coastal hotel stay before resort extras.', TRUE, 'DEMO DATA'),
  (7,  'Tokyo hotel accommodation (DEMO DATA)',               'accommodation',        'Tokyo, Japan',      'JPY', 16500.0000, 4.00, 66000.0000,  'DEMO DATA: Illustrative 4-night business-hotel stay in central Tokyo.', TRUE, 'DEMO DATA'),
  (8,  'Singapore hotel accommodation (DEMO DATA)',           'accommodation',        'Singapore',         'SGD', 210.0000,   3.00, 630.0000,    'DEMO DATA: Illustrative 3-night mid-range city hotel stay excluding service tax.', TRUE, 'DEMO DATA'),
  (9,  'Daily food expenses in India (DEMO DATA)',            'food',                 'India',             'INR', 1100.0000,  5.00, 5500.0000,   'DEMO DATA: Illustrative 5-day budget covering breakfast, lunch, dinner, coffee, and bottled water.', TRUE, 'DEMO DATA'),
  (10, 'Daily food expenses in Japan (DEMO DATA)',            'food',                 'Tokyo, Japan',      'JPY', 4800.0000,  5.00, 24000.0000,  'DEMO DATA: Illustrative 5-day casual dining, konbini snacks, and drinks budget.', TRUE, 'DEMO DATA'),
  (11, 'Daily food expenses in Thailand (DEMO DATA)',         'food',                 'Bangkok, Thailand', 'THB', 950.0000,   5.00, 4750.0000,   'DEMO DATA: Illustrative 5-day street food, cafe meals, and hydration budget.', TRUE, 'DEMO DATA'),
  (12, 'Local taxi expenses (DEMO DATA)',                     'local_transportation', 'Singapore',         'SGD', 24.0000,    4.00, 96.0000,     'DEMO DATA: Illustrative four short metered city taxi rides.', TRUE, 'DEMO DATA'),
  (13, 'Public transport expenses (DEMO DATA)',               'local_transportation', 'Tokyo, Japan',      'JPY', 1000.0000,  5.00, 5000.0000,   'DEMO DATA: Illustrative 5-day metro/rail transit card estimate.', TRUE, 'DEMO DATA'),
  (14, 'Airport transfer expenses (DEMO DATA)',               'local_transportation', 'Dubai, UAE',        'AED', 95.0000,    2.00, 190.0000,    'DEMO DATA: Illustrative arrival and departure airport shuttle/cab transfers.', TRUE, 'DEMO DATA'),
  (15, 'Museum and sightseeing tickets (DEMO DATA)',          'activities',           'Paris, France',     'EUR', 22.0000,    3.00, 66.0000,     'DEMO DATA: Illustrative entry passes for three major museums or landmarks.', TRUE, 'DEMO DATA'),
  (16, 'Guided tour expenses (DEMO DATA)',                    'activities',           'Jaipur, India',     'INR', 1800.0000,  2.00, 3600.0000,   'DEMO DATA: Illustrative half-day heritage walking or cultural tour for two.', TRUE, 'DEMO DATA'),
  (17, 'Travel insurance (DEMO DATA)',                        'hidden_fees',          'International',     'USD', 42.0000,    1.00, 42.0000,     'DEMO DATA: Illustrative single-trip medical and baggage insurance policy estimate.', TRUE, 'DEMO DATA'),
  (18, 'Foreign transaction charges (DEMO DATA)',             'hidden_fees',          'International',     'USD', 35.0000,    1.00, 35.0000,     'DEMO DATA: Illustrative 2.5% card FX markup estimate on overseas card spend.', TRUE, 'DEMO DATA'),
  (19, 'Tourist taxes and service fees (DEMO DATA)',          'taxes',                'Tokyo, Japan',      'JPY', 200.0000,   8.00, 1600.0000,   'DEMO DATA: Illustrative nightly municipal accommodation tax and booking service fees.', TRUE, 'DEMO DATA'),
  (20, 'Emergency contingency expense (DEMO DATA)',           'contingency',          'General',           'USD', 150.0000,   1.00, 150.0000,    'DEMO DATA: Illustrative 10% emergency reserve for unexpected rebookings or medical needs.', TRUE, 'DEMO DATA')
ON CONFLICT (scenario_number) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  destination = EXCLUDED.destination,
  currency = EXCLUDED.currency,
  unit_amount = EXCLUDED.unit_amount,
  quantity = EXCLUDED.quantity,
  total_amount = EXCLUDED.total_amount,
  explanation = EXCLUDED.explanation,
  is_demo = EXCLUDED.is_demo,
  demo_label = EXCLUDED.demo_label;
