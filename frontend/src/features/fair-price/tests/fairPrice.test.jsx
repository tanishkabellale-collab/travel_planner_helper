import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../../contexts/AuthContext';
import { FairPriceProvider } from '../context/FairPriceContext';
import { FairPriceOverviewPage } from '../pages/FairPriceOverviewPage';
import { ScamIntelligencePage } from '../pages/ScamIntelligencePage';
import { CommunityReportsPage } from '../pages/CommunityReportsPage';
import { TransportFareEstimatorPage } from '../pages/TransportFareEstimatorPage';
import { DEMO_BENCHMARKS, DEMO_FARE_RULES, DEMO_SCAM_GUIDES } from '../constants';
import {
  assessFairPrice,
  compareQuotes,
  estimateTransportFare,
  filterBenchmarks,
  filterScamGuides,
} from '../utils/pricingEngine';
import { analyzeScamRisk, classifyRiskLevel } from '../utils/scamRiskDetector';
import { computeScamAnalytics } from '../utils/scamAnalytics';
import {
  buildFeature7CalculatorLink,
  computeNegotiationRange,
} from '../utils/negotiationHelper';
import { buildReportFingerprint, validateCommunityReport } from '../utils/validators';
import { submitCommunityPriceReport } from '../services/fairPriceService';

const BENCHMARK_INR = {
  id: 'b-1',
  country: 'India',
  city: 'Mumbai',
  category: 'taxi_cab', // 12% tolerance
  item_name: 'Metered cab (5 km)',
  unit: 'per ride',
  currency: 'INR',
  min_price: 100,
  typical_price: 150,
  max_price: 200,
  source_type: 'demo',
  source_name: 'DEMO Benchmark Dataset',
  last_verified_at: '2026-12-01T00:00:00Z',
};

describe('Feature 8 – Fair Price Calculation Engine', () => {
  it('classifies all 5 assessment bands accurately with category tolerance', () => {
    expect(assessFairPrice({ quotedPrice: 80, quotedCurrency: 'INR', category: 'taxi_cab', benchmark: BENCHMARK_INR }).assessmentKey).toBe('below_typical');
    expect(assessFairPrice({ quotedPrice: 150, quotedCurrency: 'INR', category: 'taxi_cab', benchmark: BENCHMARK_INR }).assessmentKey).toBe('fair_price');
    // 12% tolerance above 200 => slightly_expensive up to 224
    expect(assessFairPrice({ quotedPrice: 220, quotedCurrency: 'INR', category: 'taxi_cab', benchmark: BENCHMARK_INR }).assessmentKey).toBe('slightly_expensive');
    // 2.5 * 12% = 30% above 200 => potentially_overpriced up to 260
    expect(assessFairPrice({ quotedPrice: 250, quotedCurrency: 'INR', category: 'taxi_cab', benchmark: BENCHMARK_INR }).assessmentKey).toBe('potentially_overpriced');
    expect(assessFairPrice({ quotedPrice: 350, quotedCurrency: 'INR', category: 'taxi_cab', benchmark: BENCHMARK_INR }).assessmentKey).toBe('significantly_overpriced');
  });

  it('calculates exact difference amount and percentage', () => {
    const res = assessFairPrice({
      quotedPrice: 180,
      quotedCurrency: 'INR',
      category: 'taxi_cab',
      benchmark: BENCHMARK_INR,
    });
    expect(res.ok).toBe(true);
    expect(res.differenceAmount).toBe(30);
    expect(res.differencePct).toBe(20);
  });

  it('handles missing benchmark honestly without fabricating prices', () => {
    const res = assessFairPrice({
      quotedPrice: 120,
      quotedCurrency: 'INR',
      category: 'other',
      benchmark: null,
    });
    expect(res.ok).toBe(true);
    expect(res.assessmentKey).toBe('insufficient_data');
    expect(res.typicalPrice).toBeNull();
  });

  it('rejects negative/invalid input and missing cross-currency FX rates', () => {
    expect(assessFairPrice({ quotedPrice: -10, quotedCurrency: 'INR', benchmark: BENCHMARK_INR }).ok).toBe(false);
    expect(assessFairPrice({ quotedPrice: 100, quotedCurrency: 'INR', quantity: 0, benchmark: BENCHMARK_INR }).ok).toBe(false);

    const noFx = assessFairPrice({
      quotedPrice: 5,
      quotedCurrency: 'USD',
      category: 'taxi_cab',
      benchmark: BENCHMARK_INR,
      rates: [],
    });
    expect(noFx.ok).toBe(false);
    expect(noFx.error).toBe('MISSING_EXCHANGE_RATE');

    const withFx = assessFairPrice({
      quotedPrice: 2,
      quotedCurrency: 'USD',
      category: 'taxi_cab',
      benchmark: BENCHMARK_INR,
      manualRate: 0.012,
    });
    expect(withFx.ok).toBe(true);
    expect(withFx.typicalPrice).toBeCloseTo(1.8, 2);
  });
});

describe('Feature 8 – Transport Fare Estimator & Comparison', () => {
  it('computes base slab, distance, night surcharge, waiting, and tolls accurately', () => {
    const rule = DEMO_FARE_RULES.find((r) => r.city === 'Mumbai' && r.transport_type === 'taxi');
    // base 28 (1.5 km), extra 8.5 km * 18.66 = 158.61, wait 10 * 1.5 = 15 => meter 201.61
    // night 25% = 50.4025 => 252.0125 + toll 40 => 292.01
    const res = estimateTransportFare({
      rule,
      distanceKm: 10,
      waitingMinutes: 10,
      isNight: true,
      passengers: 2,
      tollsAndFees: 40,
    });
    expect(res.ok).toBe(true);
    expect(res.breakdown.baseFare).toBe(28);
    expect(res.breakdown.distanceCharge).toBeCloseTo(158.61, 2);
    expect(res.breakdown.waitingCharge).toBe(15);
    expect(res.breakdown.nightSurcharge).toBeCloseTo(50.4, 1);
    expect(res.breakdown.tollsAndFees).toBe(40);
    expect(res.estimatedTotal).toBeCloseTo(292.01, 2);
    expect(res.perPassenger).toBeCloseTo(146.01, 2);
    expect(res.isDemo).toBe(true);
  });

  it('applies minimum fare floor and flags outdated rules', () => {
    const oldRule = {
      country: 'India',
      city: 'Test',
      transport_type: 'taxi',
      currency: 'INR',
      base_fare: 20,
      base_distance_km: 1,
      per_km_rate: 10,
      per_minute_rate: 0,
      minimum_fare: 50,
      night_surcharge_pct: 0,
      waiting_rate_per_min: 0,
      last_verified_at: '2024-01-01T00:00:00Z',
    };
    const res = estimateTransportFare({ rule: oldRule, distanceKm: 0.5 });
    expect(res.ok).toBe(true);
    expect(res.breakdown.minimumApplied).toBe(true);
    expect(res.estimatedTotal).toBe(50);
    expect(res.isOutdated).toBe(true);
    expect(estimateTransportFare({ rule: null, distanceKm: 5 }).ok).toBe(false);
  });

  it('compares multiple quotes and filters benchmarks & scams', () => {
    const cmp = compareQuotes({
      quotes: [
        { id: '1', label: 'A', amount: 200 },
        { id: '2', label: 'B', amount: 300 },
      ],
      benchmarkTypical: 250,
      currency: 'INR',
    });
    expect(cmp.spreadAmount).toBe(100);
    expect(cmp.spreadPct).toBe(50);
    expect(cmp.items[0].vsBenchmarkPct).toBe(-20);

    expect(filterBenchmarks(DEMO_BENCHMARKS, { city: 'Tokyo' }).length).toBeGreaterThan(0);
    expect(filterScamGuides(DEMO_SCAM_GUIDES, { riskLevel: 'critical' }).every((s) => s.risk_level === 'critical')).toBe(true);
  });
});

describe('Feature 8 – Community Reports & Anti-Self-Approval', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates fields, rejects future dates and bad URLs, and builds deterministic fingerprint', () => {
    const bad = validateCommunityReport({
      country: 'I',
      city: '',
      category: 'invalid',
      itemName: 'x',
      amountPaid: -5,
      currency: 'ZZZ',
      observedDate: '2099-01-01',
      evidenceUrl: 'javascript:alert(1)',
    });
    expect(bad.country).toBeTruthy();
    expect(bad.city).toBeTruthy();
    expect(bad.category).toBeTruthy();
    expect(bad.itemName).toBeTruthy();
    expect(bad.amountPaid).toBeTruthy();
    expect(bad.currency).toBeTruthy();
    expect(bad.observedDate).toBeTruthy();
    expect(bad.evidenceUrl).toBeTruthy();

    const fp1 = buildReportFingerprint({ country: 'India', city: 'Mumbai', category: 'taxi_cab', itemName: 'Cab', amountPaid: 150, currency: 'INR', observedDate: '2026-12-01' });
    const fp2 = buildReportFingerprint({ country: 'india ', city: ' mumbai', category: 'taxi_cab', itemName: 'cab', amountPaid: '150.00', currency: 'inr', observedDate: '2026-12-01' });
    expect(fp1).toBe(fp2);
  });

  it('forces pending/awaiting_review moderation status on submission regardless of caller input', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify([{ id: 'rep-1', status: 'pending', moderation_status: 'awaiting_review' }]), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await submitCommunityPriceReport(
      { accessToken: 'jwt-123', user: { id: 'u-1' } },
      {
        country: 'India',
        city: 'Mumbai',
        category: 'taxi_cab',
        itemName: 'Metered airport cab',
        amountPaid: 420,
        currency: 'INR',
        observedDate: '2026-12-01',
        status: 'approved', // attempted escalation must be ignored
        moderation_status: 'verified',
      },
      {
        runtimeConfig: {
          supabaseUrl: 'https://example.supabase.co',
          supabaseAnonKey: 'anon-key',
          isSupabaseConfigured: true,
        },
      }
    );

    const body = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(body.status).toBe('pending');
    expect(body.moderation_status).toBe('awaiting_review');
    expect(body.moderated_by).toBeNull();
    expect(body.moderated_at).toBeNull();
  });
});

describe('Feature 8 – UI Pages', () => {
  function wrap(ui) {
    return render(
      <MemoryRouter>
        <AuthProvider>
          <FairPriceProvider>{ui}</FairPriceProvider>
        </AuthProvider>
      </MemoryRouter>
    );
  }

  it('renders Fair Price Checker on Overview page and evaluates quote', async () => {
    wrap(<FairPriceOverviewPage />);
    expect(await screen.findByText(/Interactive Fair Price Checker/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Quoted Price/i), { target: { value: '2500' } });
    fireEvent.click(screen.getByRole('button', { name: /Check Quote Fairness/i }));
    expect(await screen.findByText(/Significantly overpriced/i)).toBeInTheDocument();
  });

  it('opens Scam Detail modal and filters risk levels', async () => {
    wrap(<ScamIntelligencePage />);
    expect(await screen.findByText(/Tourist Scam Alerts/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Risk Level/i), { target: { value: 'critical' } });
    const buttons = await screen.findAllByRole('button', { name: /View Details/i });
    expect(buttons.length).toBe(1);
    fireEvent.click(buttons[0]);
    expect(await screen.findByText(/What to do if affected/i)).toBeInTheDocument();
  });

  it('shows sign-in safeguard banner on Community Reports page', async () => {
    wrap(<CommunityReportsPage />);
    expect(await screen.findByText(/Moderation safeguard/i)).toBeInTheDocument();
    expect(await screen.findByText(/Sign in required/i)).toBeInTheDocument();
  });

  it('renders Scam Risk Checker and computes critical risk for multi-signal fraud description', async () => {
    wrap(<ScamIntelligencePage />);
    expect(await screen.findByText(/Interactive Scam Risk Checker/i)).toBeInTheDocument();
    expect(screen.getByText(/Sample size & confidence limitation/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Situation Description/i), {
      target: { value: 'Driver says broken meter, locked doors, pay now and scan QR code' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Assess Scam Risk/i }));
    expect(await screen.findByText(/Risk Score: 96\/100/i)).toBeInTheDocument();
    expect(screen.getAllByText(/critical risk/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /Open Help Now \/ SOS/i })).toHaveAttribute('href', '/modules/travel-help-desk');
  });

  it('renders negotiation range and Feature #7 True Cost Calculator handoff link', async () => {
    wrap(<TransportFareEstimatorPage />);
    expect(await screen.findByText(/Negotiation range:/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Quoted Fare to Compare/i), { target: { value: '900' } });
    expect(await screen.findByText(/exceeds the upper reasonable bound/i)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Add to True Cost Calculator/i });
    expect(link.getAttribute('href')).toContain('/modules/true-cost-calculator/calculator?from=fair-price');
  });
});

describe('Feature 8 – Scam Risk Detector, Analytics & Negotiation Engine', () => {
  it('classifies scam risk levels accurately across 0–100 score bands', () => {
    expect(classifyRiskLevel(10)).toBe('low');
    expect(classifyRiskLevel(25)).toBe('medium');
    expect(classifyRiskLevel(50)).toBe('high');
    expect(classifyRiskLevel(80)).toBe('critical');

    const benign = analyzeScamRisk({ description: 'Official prepaid counter with printed receipt' });
    expect(benign.level).toBe('low');
    expect(benign.disclaimer).toMatch(/not legal advice/i);

    const highRisk = analyzeScamRisk({
      description: 'Driver insists broken meter, detour to gem shop, scan QR code',
      quotedPrice: 1200,
      expectedTypicalPrice: 400,
      approachedByStranger: true,
      pressureToPayNow: true,
    });
    expect(highRisk.score).toBe(100);
    expect(highRisk.level).toBe('critical');
    expect(highRisk.matchedSignals.length).toBeGreaterThanOrEqual(4);
    expect(highRisk.immediateActions.some((a) => a.includes('1930'))).toBe(true);

    const escrowDiscount = analyzeScamRisk({
      description: 'Booking via official hotel app',
      paymentMethod: 'platform_escrow',
    });
    expect(escrowDiscount.score).toBe(0);
  });

  it('computes honest scam analytics with sample-size and demo limitations', () => {
    const empty = computeScamAnalytics([], []);
    expect(empty.totalAdvisories).toBe(0);
    expect(empty.confidenceNotice).toMatch(/sample size is zero/i);

    const summary = computeScamAnalytics(DEMO_SCAM_GUIDES, [
      { category: 'taxi_overcharging', moderation_status: 'awaiting_review' },
    ]);
    expect(summary.totalAdvisories).toBe(DEMO_SCAM_GUIDES.length);
    expect(summary.demoCount).toBe(DEMO_SCAM_GUIDES.length);
    expect(summary.communityUnverifiedCount).toBe(1);
    expect(summary.confidenceNotice).toMatch(/Low statistical confidence/i);
  });

  it('computes negotiation range and builds safe Feature #7 calculator handoff URL', () => {
    const neg = computeNegotiationRange({
      estimatedLow: 120,
      estimatedTotal: 150,
      estimatedHigh: 180,
      quotedFare: 250,
    });
    expect(neg.overchargeWarning).toBe(true);
    expect(neg.recommendedMin).toBe(120);
    expect(neg.recommendedMax).toBe(157.5);
    expect(neg.quotedDifferencePct).toBeCloseTo(66.7, 1);

    const url = buildFeature7CalculatorLink({
      transport_mode: 'taxi',
      provider: 'Airport Taxi',
      origin: 'T2',
      destination: 'Colaba',
      base_price: 450.555,
      currency: 'inr',
      source: 'fair_price_guide',
    });
    expect(url).toContain('/modules/true-cost-calculator/calculator?');
    expect(url).toContain('amount=450.56');
    expect(url).toContain('currency=INR');
  });
});
