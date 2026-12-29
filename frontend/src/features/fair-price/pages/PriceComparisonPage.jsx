import { useMemo, useState } from 'react';
import { Plus, Scale, Trash2 } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { SUPPORTED_CURRENCIES, formatCurrency } from '../../cost-calculator/currencies';
import { useFairPrice } from '../context/FairPriceContext';
import { compareQuotes } from '../utils/pricingEngine';

export function PriceComparisonPage() {
  const { benchmarks } = useFairPrice();
  const [currency, setCurrency] = useState('INR');
  const [selectedBenchmarkId, setSelectedBenchmarkId] = useState('');
  const [quotes, setQuotes] = useState([
    { id: 'q-1', label: 'Quote 1', amount: '160' },
    { id: 'q-2', label: 'Quote 2', amount: '240' },
  ]);

  const matchingBenchmarks = useMemo(
    () => benchmarks.filter((b) => b.currency === currency),
    [benchmarks, currency]
  );

  const selectedBenchmark =
    matchingBenchmarks.find((b) => b.id === selectedBenchmarkId) || null;

  const comparison = useMemo(
    () =>
      compareQuotes({
        quotes,
        benchmarkTypical: selectedBenchmark ? selectedBenchmark.typical_price : null,
        currency,
      }),
    [quotes, selectedBenchmark, currency]
  );

  function addQuote() {
    setQuotes((prev) => [
      ...prev,
      { id: `q-${Date.now()}`, label: `Quote ${prev.length + 1}`, amount: '' },
    ]);
  }

  function updateQuote(id, patch) {
    setQuotes((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  }

  function removeQuote(id) {
    setQuotes((prev) => (prev.length > 2 ? prev.filter((q) => q.id !== id) : prev));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="brand">Price Comparison</Badge>}
        title="Compare Multiple Quotes"
        description="Compare quotes you actually received side-by-side against each other and an optional stored reference benchmark."
        actions={
          <Button size="sm" onClick={addQuote}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Quote
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Your Quotes
          </CardTitle>
          <CardDescription>
            Enter the exact quotes you received from drivers, sellers, or providers — we do not fabricate third-party offers or ratings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Comparison Currency"
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value);
                setSelectedBenchmarkId('');
              }}
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </Select>

            <Select
              label="Optional Reference Benchmark"
              value={selectedBenchmarkId}
              onChange={(e) => setSelectedBenchmarkId(e.target.value)}
            >
              <option value="">None (compare quotes only)</option>
              {matchingBenchmarks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.city}: {b.item_name} ({formatCurrency(b.typical_price, b.currency)})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-3">
            {quotes.map((q) => (
              <div key={q.id} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1.5fr_1fr_auto] sm:items-end dark:border-slate-800">
                <Input
                  label="Label / Option"
                  value={q.label}
                  onChange={(e) => updateQuote(q.id, { label: e.target.value })}
                />
                <Input
                  label={`Amount (${currency})`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={q.amount}
                  onChange={(e) => updateQuote(q.id, { amount: e.target.value })}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={quotes.length <= 2}
                  aria-label={`Remove ${q.label}`}
                  onClick={() => removeQuote(q.id)}
                >
                  <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {comparison.items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Comparison Breakdown</CardTitle>
            <CardDescription>
              Spread between lowest and highest quote:{' '}
              <strong>{formatCurrency(comparison.spreadAmount, currency)}</strong> (
              {comparison.spreadPct.toFixed(1)}%)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Option</th>
                    <th className="px-4 py-2.5 text-right">Quoted</th>
                    <th className="px-4 py-2.5 text-right">vs. Lowest</th>
                    {selectedBenchmark && (
                      <th className="px-4 py-2.5 text-right">vs. Benchmark Typical</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                  {comparison.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                        {item.label}{' '}
                        {item.isLowest && <Badge variant="success" className="ml-1.5">Lowest</Badge>}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(item.amount, currency)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">
                        {item.isLowest
                          ? 'Baseline'
                          : `+${formatCurrency(item.vsLowestAmount, currency)} (+${item.vsLowestPct.toFixed(1)}%)`}
                      </td>
                      {selectedBenchmark && (
                        <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                          {item.vsBenchmarkAmount > 0 ? '+' : ''}
                          {formatCurrency(item.vsBenchmarkAmount, currency)} (
                          {item.vsBenchmarkPct > 0 ? '+' : ''}
                          {item.vsBenchmarkPct.toFixed(1)}%)
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
