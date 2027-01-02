import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../../contexts/AuthContext';
import { CostCalculatorProvider } from '../context/CostCalculatorContext';
import { CostCalculatorShell } from '../components/CostCalculatorShell';
import { CostCalculatorOverviewPage } from '../pages/CostCalculatorOverviewPage';
import { TripConfigurationPage } from '../pages/TripConfigurationPage';
import { CalculatorExpensesPage } from '../pages/CalculatorExpensesPage';
import { BudgetAnalyticsPage } from '../pages/BudgetAnalyticsPage';
import { SavedTripsPage } from '../pages/SavedTripsPage';
import { CostReportsPage } from '../pages/CostReportsPage';
import {
  computeBudgetVariance,
  computeCostScenarios,
  generateCostRecommendations,
} from '../utils/costIntelligence';
import {
  computeInflationAdjustedCost,
  filterComparableCpiSeries,
} from '../utils/cpiAdapter';
import {
  clearCachedFxRates,
  readCachedFxRates,
  writeCachedFxRates,
} from '../utils/fxCache';
import {
  clearLocalCostDraft,
  computeCostDraftFingerprint,
  getCostDraftStorageKey,
  readLocalCostDraft,
  writeLocalCostDraft,
} from '../utils/localCostDraft';

const SAMPLE_CALC = {
  primaryCurrency: 'INR',
  tripDays: 5,
  nights: 4,
  travellers: { total: 2, adults: 2, children: 0 },
  grandTotal: 50000,
  perPersonTotal: 25000,
  dailyAverage: 10000,
  targetBudget: 40000,
  remainingBudget: -10000,
  budgetUtilizationPct: 125,
  actualTotal: 42000,
  fxConversionFeeTotal: 0,
  usesDemoRates: true,
  subtotals: {
    contingencyReserve: 1000,
    preContingencySubtotal: 49000,
    taxes: 2000,
    hiddenFees: 0,
  },
  categoryBreakdown: [
    { key: 'accommodation', label: 'Accommodation', amount: 26000, sharePct: 52 },
    { key: 'food', label: 'Food', amount: 11000, sharePct: 22 },
    { key: 'shopping', label: 'Shopping', amount: 12000, sharePct: 24 },
    { key: 'contingency', label: 'Contingency', amount: 1000, sharePct: 2 },
  ],
};

describe('Feature 7 – Cost Scenarios, Variance & Explainable Recommendations', () => {
  it('computes Low < Expected < High scenarios with per-person and daily math', () => {
    const scenarios = computeCostScenarios(SAMPLE_CALC);
    expect(scenarios).toHaveLength(3);
    const [low, expected, high] = scenarios;
    expect(low.id).toBe('low');
    expect(expected.total).toBe(50000);
    expect(high.id).toBe('high');
    expect(low.total).toBeLessThan(expected.total);
    expect(high.total).toBeGreaterThan(expected.total);
    expect(expected.perPerson).toBe(25000);
    expect(expected.dailyAverage).toBe(10000);
  });

  it('classifies budget variance accurately across healthy, caution, warning, and over_budget', () => {
    expect(computeBudgetVariance({ ...SAMPLE_CALC, grandTotal: 50000, targetBudget: 40000 }).alertLevel).toBe('over_budget');
    expect(computeBudgetVariance({ ...SAMPLE_CALC, grandTotal: 37000, targetBudget: 40000 }).alertLevel).toBe('warning');
    expect(computeBudgetVariance({ ...SAMPLE_CALC, grandTotal: 32000, targetBudget: 40000 }).alertLevel).toBe('caution');
    expect(computeBudgetVariance({ ...SAMPLE_CALC, grandTotal: 20000, targetBudget: 40000 }).alertLevel).toBe('healthy');
    expect(computeBudgetVariance({ ...SAMPLE_CALC, targetBudget: 0 }).alertLevel).toBe('none');
  });

  it('generates explainable recommendations with reasons for every rule', () => {
    const recs = generateCostRecommendations(SAMPLE_CALC, {
      hasFuelOrTransport: false,
      hasHiddenFeeItems: false,
    });
    const ids = recs.map((r) => r.id);
    expect(ids).toContain('over-budget');
    expect(ids).toContain('dominant-accommodation');
    expect(ids).toContain('high-shopping');
    expect(ids).toContain('missing-hidden-fees');
    expect(ids).toContain('low-reserve');
    expect(ids).toContain('check-transport');
    expect(ids).toContain('demo-fx-notice');
    for (const r of recs) {
      expect(r.reason.length).toBeGreaterThan(10);
    }
  });
});

describe('Feature 7 – MoSPI CPI Adapter, FX Cache & User-Isolated Local Drafts', () => {
  afterEach(() => {
    clearCachedFxRates();
    clearLocalCostDraft('user-a');
    clearLocalCostDraft('user-b');
    clearLocalCostDraft(null);
  });

  it('adjusts trip cost using official CPI records of the same base year and rejects mixed base years', () => {
    const records = [
      { base_year: '2012', year: 2024, month: 1, state_name: 'All India', index_value: 185.0 },
      { base_year: '2012', year: 2025, month: 1, state_name: 'All India', index_value: 194.25 },
      { base_year: '2024', year: 2025, month: 1, state_name: 'All India', index_value: 105.0 },
    ];
    const comparable = filterComparableCpiSeries(records, { baseYear: '2012', stateName: 'All India' });
    expect(comparable).toHaveLength(2);

    const adj = computeInflationAdjustedCost({
      amount: 10000,
      fromRecord: comparable[0],
      toRecord: comparable[1],
    });
    expect(adj.ok).toBe(true);
    expect(adj.adjustedAmount).toBe(10500);
    expect(adj.changePct).toBe(5);

    const mixed = computeInflationAdjustedCost({
      amount: 10000,
      fromRecord: records[0],
      toRecord: records[2],
    });
    expect(mixed.ok).toBe(false);
    expect(mixed.reason).toMatch(/incompatible CPI base years/i);
  });

  it('caches FX rates with TTL expiry metadata and handles expired offline fallback', () => {
    const now = Date.parse('2027-01-02T12:00:00Z');
    const saved = writeCachedFxRates(
      [{ code: 'INR', rate_to_usd: 0.012, rate_source: 'live_fx_proxy', is_demo: false }],
      { source: 'configured_fx_provider', ttlMs: 3600_000, nowMs: now }
    );
    expect(saved).not.toBeNull();
    expect(readCachedFxRates(now + 1000).isExpired).toBe(false);
    expect(readCachedFxRates(now + 7200_000).isExpired).toBe(true);
    expect(readCachedFxRates(now + 7200_000).envelope.rates).toHaveLength(1);
  });

  it('isolates local cost drafts per authenticated user and computes deterministic fingerprints', () => {
    expect(getCostDraftStorageKey('user-a')).not.toBe(getCostDraftStorageKey('user-b'));
    expect(getCostDraftStorageKey('user-a')).not.toBe(getCostDraftStorageKey(null));

    const bundle = { trip: { trip_name: 'Goa', destination_country: 'India', departure_date: '2027-02-01', return_date: '2027-02-05' }, transports: [], accommodations: [], expenses: [] };
    expect(writeLocalCostDraft(bundle, 'user-a', 'local_draft')).toBe(true);
    expect(readLocalCostDraft('user-a')?.bundle.trip.trip_name).toBe('Goa');
    expect(readLocalCostDraft('user-b')).toBeNull();
    expect(computeCostDraftFingerprint(bundle)).toBe(computeCostDraftFingerprint(bundle));
  });

  it('verifies FX proxy Edge Function never exposes secrets or fabricates rates', () => {
    const fnSource = readFileSync(
      resolve(process.cwd(), '../supabase/functions/fetch-fx-rates/index.ts'),
      'utf8'
    );
    expect(fnSource).toContain("Deno.env.get('FX_API_URL')");
    expect(fnSource).toContain("Deno.env.get('FX_API_KEY')");
    expect(fnSource).toContain('FX_PROVIDER_UNCONFIGURED');
    expect(fnSource).not.toMatch(/VITE_.*KEY/);
  });
});

describe('Feature 7 – Upgraded UI Pages', () => {
  function wrap(ui) {
    return render(
      <MemoryRouter>
        <AuthProvider>
          <CostCalculatorProvider>{ui}</CostCalculatorProvider>
        </AuthProvider>
      </MemoryRouter>
    );
  }

  it('renders Budget Analytics with scenarios, explainable recommendations, and CPI section', async () => {
    wrap(<BudgetAnalyticsPage />);
    expect(await screen.findByText(/Cost Scenario Comparison/i)).toBeInTheDocument();
    expect(screen.getByText(/Explainable Recommendations/i)).toBeInTheDocument();
    expect(screen.getByText(/Inflation-Adjusted Cost Comparison/i)).toBeInTheDocument();
  });

  it('renders Cost Reports with CSV download and print controls', async () => {
    wrap(<CostReportsPage />);
    expect(await screen.findByRole('button', { name: /Download CSV/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Print Summary/i })).toBeInTheDocument();
  });

  it('renders all 6 Feature #7 routes cleanly inside CostCalculatorShell', async () => {
    const cases = [
      ['/modules/true-cost-calculator', /True Cost Calculator/i],
      ['/modules/true-cost-calculator/configure', /Trip Configuration/i],
      ['/modules/true-cost-calculator/calculator', /Calculator & Expenses/i],
      ['/modules/true-cost-calculator/analytics', /Budget Analytics, Scenarios & Recommendations/i],
      ['/modules/true-cost-calculator/trips', /Saved Trips/i],
      ['/modules/true-cost-calculator/reports', /Trip Cost Reports/i],
    ];

    for (const [route, heading] of cases) {
      const { unmount } = render(
        <MemoryRouter initialEntries={[route]}>
          <AuthProvider>
            <Routes>
              <Route
                path="/modules/true-cost-calculator"
                element={
                  <CostCalculatorProvider>
                    <CostCalculatorShell />
                  </CostCalculatorProvider>
                }
              >
                <Route index element={<CostCalculatorOverviewPage />} />
                <Route path="configure" element={<TripConfigurationPage />} />
                <Route path="calculator" element={<CalculatorExpensesPage />} />
                <Route path="analytics" element={<BudgetAnalyticsPage />} />
                <Route path="trips" element={<SavedTripsPage />} />
                <Route path="reports" element={<CostReportsPage />} />
              </Route>
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      );
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      unmount();
    }
  });

  it('handles zero, negative, invalid, and extremely large scenario/CPI inputs safely', () => {
    const zeroScenarios = computeCostScenarios({ grandTotal: 0, categoryBreakdown: [] });
    expect(zeroScenarios.every((s) => s.total === 0)).toBe(true);

    const largeScenarios = computeCostScenarios({
      grandTotal: 1_000_000_000,
      tripDays: 100,
      travellers: { total: 10 },
      categoryBreakdown: [{ key: 'transportation', label: 'Transport', amount: 1_000_000_000, sharePct: 100 }],
    });
    expect(largeScenarios[0].total).toBe(900_000_000);
    expect(largeScenarios[1].perPerson).toBe(100_000_000);
    expect(largeScenarios[2].total).toBe(1_180_000_000);

    const negCpi = computeInflationAdjustedCost({
      amount: -500,
      fromRecord: { base_year: '2012', year: 2024, month: 1, state_name: 'All India', index_value: 180 },
      toRecord: { base_year: '2012', year: 2025, month: 1, state_name: 'All India', index_value: 190 },
    });
    expect(negCpi.ok).toBe(false);
  });
});
