import { useMemo, useState } from 'react';
import { CopyPlus, Search, X } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { useCostCalculator } from '../context/CostCalculatorContext';
import { formatCurrency } from '../currencies';

export function DemoScenariosDrawer({ onClose }) {
  const { demoScenarios, saveTransport, saveAccommodation, saveExpense, bundle } =
    useCostCalculator();
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return demoScenarios;
    return demoScenarios.filter((s) =>
      [s.title, s.category, s.destination, s.explanation, s.currency]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [demoScenarios, query]);

  async function handleCopyScenario(scenario) {
    const cat = String(scenario.category || '').toLowerCase();
    if (cat === 'transport' || cat === 'flight' || cat === 'train' || cat === 'bus' || cat === 'local_transport') {
      const mode =
        cat === 'local_transport'
          ? 'public_transport'
          : ['flight', 'train', 'bus'].includes(cat)
            ? cat
            : scenario.title?.toLowerCase().includes('train')
              ? 'train'
              : scenario.title?.toLowerCase().includes('bus')
                ? 'bus'
                : scenario.title?.toLowerCase().includes('taxi')
                  ? 'taxi'
                  : 'flight';
      await saveTransport({
        transport_mode: mode,
        provider: `${scenario.title} (DEMO)`,
        origin: '',
        destination: scenario.destination || '',
        base_price: Number(scenario.unit_amount),
        taxes: 0,
        additional_charges: 0,
        passengers: Math.max(1, Math.round(Number(scenario.quantity) || 1)),
        pricing_scope: 'per_person',
        currency: scenario.currency || bundle.trip?.primary_currency || 'INR',
        is_estimate: true,
      });
    } else if (cat === 'accommodation' || cat === 'hotel') {
      await saveAccommodation({
        property_name: `${scenario.title} (DEMO)`,
        check_in_date: bundle.trip?.departure_date,
        check_out_date: bundle.trip?.return_date,
        rooms: 1,
        price_per_night: Number(scenario.unit_amount),
        cleaning_fee: 0,
        taxes: 0,
        service_charges: 0,
        currency: scenario.currency || bundle.trip?.primary_currency || 'INR',
        is_estimate: true,
      });
    } else {
      const section = ['food', 'activities', 'hidden', 'insurance', 'contingency'].includes(cat)
        ? cat
        : cat === 'hidden_fee' || cat === 'taxes'
          ? 'hidden'
          : 'other';
      await saveExpense({
        section,
        category: scenario.category || 'Demo Expense',
        title: `${scenario.title} (DEMO)`,
        unit_amount: Number(scenario.unit_amount),
        quantity: Number(scenario.quantity) || 1,
        charge_type: 'fixed',
        billing_cycle: 'one_time',
        pricing_scope: 'group',
        taxes: 0,
        fees: 0,
        currency: scenario.currency || bundle.trip?.primary_currency || 'INR',
        is_estimate: true,
        notes: `DEMO DATA: ${scenario.explanation || ''}`.trim(),
      });
    }
    setCopiedId(scenario.id || scenario.scenario_number);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="20 Demonstration Travel Cost Scenarios"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                20 Demonstration Expense Scenarios
              </h2>
              <Badge variant="warning">DEMO DATA</Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Read-only illustrative scenarios from Supabase seed data — copy any item into your active trip.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close demonstration scenarios"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 px-6 py-3 dark:border-slate-800">
          <div className="relative">
            <Input
              aria-label="Search demo scenarios"
              placeholder="Filter by destination, category, currency, or keyword..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
          <Alert variant="info">
            These 20 scenarios use plausible illustrative figures labelled as <strong>DEMO DATA</strong>. Always verify live fares, hotel rates, and bank fees before booking.
          </Alert>

          {filtered.length === 0 ? (
            <EmptyState
              title="No demonstration records loaded"
              description="Connect Supabase and run the Feature 7 seed script (supabase/seeds/202612270002_cost_calculator_demo_seed.sql) to inspect all 20 scenarios."
              className="py-10"
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {filtered.map((s) => {
                const key = s.id || s.scenario_number;
                const isCopied = copiedId === key;
                return (
                  <div
                    key={key}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="warning">DEMO #{s.scenario_number}</Badge>
                        <Badge variant="neutral">{s.category}</Badge>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {s.destination}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{s.title}</p>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {s.explanation}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {formatCurrency(s.total_amount, s.currency)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {s.unit_amount} × {s.quantity} {s.currency}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={isCopied ? 'secondary' : 'primary'}
                        onClick={() => handleCopyScenario(s)}
                      >
                        <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        {isCopied ? 'Copied' : 'Copy to Trip'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 px-6 py-3 dark:border-slate-800">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
