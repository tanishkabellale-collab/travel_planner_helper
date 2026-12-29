import { describe, it, expect } from 'vitest';
import {
  SUPPORTED_CURRENCIES,
  convertCurrency,
  formatCurrency,
  resolveExchangeRate,
  roundToCurrency,
} from './currencies';
import {
  calculateNights,
  calculateTripDays,
  validateAccommodationItem,
  validateExpenseItem,
  validateTransportItem,
  validateTripConfig,
} from './validators';
import {
  calculateAccommodationLine,
  calculateExpenseLine,
  calculateTransportLine,
  calculateTripCosts,
} from './calculationEngine';

const DEMO_RATES = [
  { code: 'USD', rate_to_usd: 1.0, rate_source: 'seeded_demo', is_demo: true },
  { code: 'INR', rate_to_usd: 0.012, rate_source: 'seeded_demo', is_demo: true },
  { code: 'JPY', rate_to_usd: 0.0065, rate_source: 'seeded_demo', is_demo: true },
  { code: 'EUR', rate_to_usd: 1.08, rate_source: 'seeded_demo', is_demo: true },
  { code: 'SGD', rate_to_usd: 0.75, rate_source: 'seeded_demo', is_demo: true },
];

const BASE_TRIP = {
  tripName: 'Goa Winter Getaway',
  destinationCountry: 'India',
  departureDate: '2026-12-20',
  returnDate: '2026-12-23', // 4 days, 3 nights
  adultsCount: 2,
  childrenCount: 0,
  travellersTotal: 2,
  primaryCurrency: 'INR',
  targetBudget: 50000,
  travelStyle: 'standard',
};

describe('Feature 7 – Currencies & Explicit Rate Math', () => {
  it('supports all 20 required currencies with proper decimal precision', () => {
    const required = [
      'INR', 'USD', 'EUR', 'GBP', 'JPY', 'AED', 'SGD', 'THB', 'AUD', 'CAD',
      'CHF', 'MYR', 'IDR', 'NPR', 'LKR', 'CNY', 'KRW', 'VND', 'BDT', 'SAR',
    ];
    const codes = SUPPORTED_CURRENCIES.map((c) => c.code);
    for (const code of required) {
      expect(codes).toContain(code);
    }
    expect(roundToCurrency(1234.56, 'JPY')).toBe(1235);
    expect(roundToCurrency(1234.56, 'KRW')).toBe(1235);
    expect(roundToCurrency(1234.56, 'VND')).toBe(1235);
    expect(roundToCurrency(10.005, 'USD')).toBe(10.01);
    expect(formatCurrency(5000, 'JPY')).toContain('5,000');
  });

  it('returns explicit MISSING_EXCHANGE_RATE error when rates are unavailable', () => {
    const res = convertCurrency({
      amount: 100,
      fromCurrency: 'EUR',
      toCurrency: 'INR',
      rates: {},
    });
    expect(res.ok).toBe(false);
    expect(res.error).toBe('MISSING_EXCHANGE_RATE');
  });

  it('converts currencies accurately with conversion fees, spread, and demo labels', () => {
    const res = convertCurrency({
      amount: 100,
      fromCurrency: 'USD',
      toCurrency: 'INR',
      rates: DEMO_RATES,
      conversionFeePct: 2,
      spreadPct: 1,
    });
    expect(res.ok).toBe(true);
    expect(res.isDemo).toBe(true);
    expect(res.rateSourceLabel).toMatch(/DEMO RATE/i);
    // 100 * (1.0 / 0.012) = 8333.33
    expect(res.convertedAmount).toBe(8333.33);
    expect(res.conversionFeeAmount).toBe(166.67);
    expect(res.spreadCostAmount).toBe(83.33);
    expect(res.totalWithFees).toBe(8583.33);
  });

  it('supports manual override rates and rejects invalid exchange rates', () => {
    const manual = resolveExchangeRate({
      fromCurrency: 'USD',
      toCurrency: 'INR',
      manualRate: 84.5,
    });
    expect(manual.ok).toBe(true);
    expect(manual.rate).toBe(84.5);
    expect(manual.rateSource).toBe('manual');
    expect(manual.isDemo).toBe(false);

    const invalid = resolveExchangeRate({
      fromCurrency: 'USD',
      toCurrency: 'INR',
      manualRate: -10,
    });
    expect(invalid.ok).toBe(false);
    expect(invalid.error).toBe('INVALID_EXCHANGE_RATE');
  });
});

describe('Feature 7 – Validators & Date Helpers', () => {
  it('computes accurate trip days and accommodation nights across month boundaries', () => {
    expect(calculateNights('2026-12-30', '2027-01-02')).toBe(3);
    expect(calculateTripDays('2026-12-30', '2027-01-02')).toBe(4);
    expect(calculateNights('2026-12-25', '2026-12-25')).toBe(0);
  });

  it('rejects invalid dates, mismatched adult/child counts, and negative inputs', () => {
    const tripErrs = validateTripConfig({
      tripName: 'A',
      destinationCountry: '',
      departureDate: '2026-12-25',
      returnDate: '2026-12-20',
      adultsCount: 2,
      childrenCount: 1,
      travellersTotal: 2,
      primaryCurrency: 'XYZ',
      targetBudget: -100,
    });
    expect(tripErrs.tripName).toBeDefined();
    expect(tripErrs.destinationCountry).toBeDefined();
    expect(tripErrs.returnDate).toBeDefined();
    expect(tripErrs.travellersTotal).toBeDefined();
    expect(tripErrs.primaryCurrency).toBeDefined();
    expect(tripErrs.targetBudget).toBeDefined();

    expect(validateTransportItem({ transportMode: 'plane', provider: '', basePrice: -5 }).basePrice).toBeDefined();
    expect(validateAccommodationItem({ propertyName: '', checkInDate: '2026-12-22', checkOutDate: '2026-12-21', rooms: 0, pricePerNight: -10 }).checkOutDate).toBeDefined();
    expect(validateExpenseItem({ section: 'food', category: 'a', title: '', unitAmount: 150, chargeType: 'percentage', quantity: 0 }).unitAmount).toBeDefined();
  });
});

describe('Feature 7 – Calculation Engine', () => {
  it('calculates basic trip totals, per-person, daily average, and avoids double counting taxes/fees', () => {
    const result = calculateTripCosts({
      trip: BASE_TRIP,
      transports: [
        {
          id: 't1',
          transportMode: 'flight',
          provider: 'IndiGo',
          basePrice: 5000,
          taxes: 1000,
          additionalCharges: 400,
          passengers: 2,
          pricingScope: 'per_person',
          currency: 'INR',
        },
        {
          id: 't2',
          transportMode: 'taxi',
          provider: 'Airport Cab',
          basePrice: 1200,
          taxes: 0,
          additionalCharges: 100,
          passengers: 2,
          pricingScope: 'group',
          currency: 'INR',
        },
      ],
      accommodations: [
        {
          id: 'a1',
          propertyName: 'Coastal Inn',
          checkInDate: '2026-12-20',
          checkOutDate: '2026-12-23', // 3 nights
          rooms: 1,
          pricePerNight: 4000,
          cleaningFee: 500,
          taxes: 1440,
          serviceCharges: 300,
          currency: 'INR',
        },
      ],
      expenses: [
        {
          id: 'e1',
          section: 'food',
          category: 'meals',
          title: 'Daily meals',
          unitAmount: 800,
          quantity: 1,
          billingCycle: 'per_day',
          pricingScope: 'per_person',
          taxes: 200,
          fees: 0,
          currency: 'INR',
        },
        {
          id: 'e2',
          section: 'activities',
          category: 'sightseeing',
          title: 'Fort entry tickets',
          unitAmount: 300,
          quantity: 2,
          billingCycle: 'one_time',
          pricingScope: 'group',
          taxes: 0,
          fees: 0,
          currency: 'INR',
        },
      ],
      currencySettings: { contingencyPct: 10 },
      rates: DEMO_RATES,
    });

    expect(result.ok).toBe(true);
    // Transport base: 5000 * 2 = 10000; localTransport base: 1200
    expect(result.subtotals.transportation).toBe(10000);
    expect(result.subtotals.localTransportation).toBe(1200);
    // Accommodation base: 4000 * 1 * 3 = 12000
    expect(result.subtotals.accommodation).toBe(12000);
    // Food base: 800 * 4 days * 2 people = 6400
    expect(result.subtotals.food).toBe(6400);
    // Activities base: 300 * 2 = 600
    expect(result.subtotals.activities).toBe(600);
    // Taxes: 1000 + 1440 + 200 = 2640
    expect(result.subtotals.taxes).toBe(2640);
    // Hidden fees: 400 + 100 + 500 + 300 = 1300
    expect(result.subtotals.hiddenFees).toBe(1300);

    // Pre-contingency sum = 10000 + 1200 + 12000 + 6400 + 600 + 2640 + 1300 = 34140 (zero double-counting!)
    expect(result.subtotals.preContingencySubtotal).toBe(34140);
    // 10% contingency = 3414
    expect(result.subtotals.contingencyReserve).toBe(3414);
    expect(result.grandTotal).toBe(37554);
    expect(result.perPersonTotal).toBe(18777);
    expect(result.dailyAverage).toBe(9388.5);
    expect(result.remainingBudget).toBe(12446);
    expect(result.budgetUtilizationPct).toBe(75.11);
    expect(result.warnings.some((w) => w.code === 'BUDGET_OVER_75')).toBe(true);
  });

  it('handles adult and child traveller pricing accurately', () => {
    const line = calculateExpenseLine(
      {
        section: 'food',
        category: 'meals',
        title: 'Family Buffet',
        adultUnitAmount: 1000,
        childUnitAmount: 500,
        unitAmount: 1000,
        quantity: 1,
        billingCycle: 'per_day',
        pricingScope: 'per_person',
        currency: 'INR',
      },
      {
        tripDays: 3,
        travellers: { adults: 2, children: 2, total: 4, effectiveCount: 3 },
      }
    );
    expect(line.ok).toBe(true);
    // (2 * 1000 + 2 * 500) * 3 days = 9000
    expect(line.base).toBe(9000);
  });

  it('handles decimal precision without IEEE-754 floating-point errors (0.1 + 0.2)', () => {
    const result = calculateTripCosts({
      trip: { ...BASE_TRIP, primaryCurrency: 'USD', targetBudget: 100 },
      expenses: [
        { section: 'food', category: 'snacks', title: 'Snack 1', unitAmount: 0.1, quantity: 1, currency: 'USD' },
        { section: 'food', category: 'snacks', title: 'Snack 2', unitAmount: 0.2, quantity: 1, currency: 'USD' },
        { section: 'food', category: 'coffee', title: 'Coffee', unitAmount: 19.99, quantity: 3, currency: 'USD' },
      ],
      currencySettings: { contingencyPct: 0 },
      rates: DEMO_RATES,
    });
    expect(result.ok).toBe(true);
    // 0.1 + 0.2 + 59.97 = 60.27 exact
    expect(result.grandTotal).toBe(60.27);
  });

  it('converts multi-currency expenses into primary currency and flags missing rates', () => {
    const okResult = calculateTripCosts({
      trip: { ...BASE_TRIP, primaryCurrency: 'USD', targetBudget: 500 },
      expenses: [
        { section: 'activities', category: 'tickets', title: 'Museum', unitAmount: 100, quantity: 1, currency: 'EUR' },
      ],
      currencySettings: { contingencyPct: 0 },
      rates: DEMO_RATES,
    });
    expect(okResult.ok).toBe(true);
    expect(okResult.grandTotal).toBe(108);
    expect(okResult.usesDemoRates).toBe(true);

    const missingRate = calculateTripCosts({
      trip: { ...BASE_TRIP, primaryCurrency: 'USD', targetBudget: 500 },
      expenses: [
        { section: 'activities', category: 'tickets', title: 'Market', unitAmount: 100, quantity: 1, currency: 'THB' },
      ],
      rates: DEMO_RATES, // THB omitted intentionally
    });
    expect(missingRate.ok).toBe(false);
    expect(missingRate.validation.currencyErrors.length).toBeGreaterThan(0);
    expect(missingRate.validation.currencyErrors[0].code).toBe('MISSING_EXCHANGE_RATE');
  });

  it('triggers >90% and >100% budget exceeded alerts accurately', () => {
    const over90 = calculateTripCosts({
      trip: { ...BASE_TRIP, primaryCurrency: 'USD', targetBudget: 100 },
      expenses: [{ section: 'other', category: 'shopping', title: 'Gear', unitAmount: 95, quantity: 1, currency: 'USD' }],
    });
    expect(over90.budgetUtilizationPct).toBe(95);
    expect(over90.warnings.some((w) => w.code === 'BUDGET_OVER_90')).toBe(true);

    const exceeded = calculateTripCosts({
      trip: { ...BASE_TRIP, primaryCurrency: 'USD', targetBudget: 100 },
      expenses: [{ section: 'other', category: 'shopping', title: 'Gear', unitAmount: 125, quantity: 1, currency: 'USD' }],
    });
    expect(exceeded.remainingBudget).toBe(-25);
    expect(exceeded.warnings.some((w) => w.code === 'BUDGET_EXCEEDED')).toBe(true);
  });

  it('handles empty expenses cleanly and rejects negative/invalid line items', () => {
    const emptyRes = calculateTripCosts({
      trip: BASE_TRIP,
      rates: DEMO_RATES,
    });
    expect(emptyRes.ok).toBe(true);
    expect(emptyRes.grandTotal).toBe(0);
    expect(emptyRes.remainingBudget).toBe(50000);

    expect(calculateTransportLine({ transportMode: 'flight', provider: 'Air', basePrice: -10, currency: 'USD' }).ok).toBe(false);
    expect(calculateAccommodationLine({ propertyName: 'Hotel', checkInDate: '2026-12-20', checkOutDate: '2026-12-20', pricePerNight: 100, currency: 'USD' }).ok).toBe(false);
  });

  it('produces strictly deterministic results across repeated invocations', () => {
    const input = {
      trip: BASE_TRIP,
      transports: [{ transportMode: 'train', provider: 'Express', basePrice: 750, taxes: 50, passengers: 2, currency: 'INR' }],
      accommodations: [{ propertyName: 'Stay', checkInDate: '2026-12-20', checkOutDate: '2026-12-22', rooms: 1, pricePerNight: 2500, currency: 'INR' }],
      expenses: [{ section: 'hidden', category: 'fees', title: 'Booking fee', unitAmount: 2.5, chargeType: 'percentage', currency: 'INR' }],
      currencySettings: { contingencyPct: 5 },
      rates: DEMO_RATES,
    };

    const run1 = calculateTripCosts(input);
    const run2 = calculateTripCosts(input);
    expect(run1).toEqual(run2);
  });
});
