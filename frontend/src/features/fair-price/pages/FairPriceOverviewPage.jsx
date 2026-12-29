import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Car,
  CheckCircle2,
  MapPin,
  Scale,
  Search,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { SUPPORTED_CURRENCIES, formatCurrency } from '../../cost-calculator/currencies';
import { PRICE_CATEGORIES, PRICE_CATEGORY_MAP, SOURCE_TYPE_META } from '../constants';
import { useFairPrice } from '../context/FairPriceContext';
import { assessFairPrice } from '../utils/pricingEngine';

export function FairPriceOverviewPage() {
  const { benchmarks, scamGuides, fareRules, rates, myReports } = useFairPrice();

  const cities = useMemo(
    () => [...new Set(benchmarks.map((b) => `${b.city}, ${b.country}`))].sort(),
    [benchmarks]
  );

  const [selectedLocation, setSelectedLocation] = useState(cities[0] || '');
  const [category, setCategory] = useState('taxi_cab');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [quotedPrice, setQuotedPrice] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [quantity, setQuantity] = useState('1');
  const [additionalCharges, setAdditionalCharges] = useState('0');
  const [manualRate, setManualRate] = useState('');
  const [result, setResult] = useState(null);

  const matchingBenchmarks = useMemo(() => {
    const [cityPart, countryPart] = selectedLocation.split(',').map((s) => s.trim());
    return benchmarks.filter((b) => {
      if (cityPart && b.city !== cityPart) return false;
      if (countryPart && b.country !== countryPart) return false;
      if (category && b.category !== category) return false;
      return true;
    });
  }, [benchmarks, selectedLocation, category]);

  const activeBenchmark =
    matchingBenchmarks.find((b) => b.id === selectedItemId) || matchingBenchmarks[0] || null;

  function handleCheckPrice(e) {
    e.preventDefault();
    const res = assessFairPrice({
      quotedPrice,
      quotedCurrency: currency,
      quantity,
      additionalCharges,
      category,
      benchmark: activeBenchmark,
      rates,
      manualRate: manualRate ? Number(manualRate) : null,
    });
    setResult(res);
  }

  const recentBenchmarks = useMemo(() => benchmarks.slice(0, 4), [benchmarks]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="brand">Safety &amp; Value</Badge>}
        title="Fair Price Guide & Tourist Scam Alerts"
        description="Check quoted prices against local reference ranges, estimate metered transport fares, and stay informed about common tourist scams."
        actions={
          <Button as={Link} to="/modules/fair-price-guide/scams" variant="secondary" size="sm">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Scam Alerts
          </Button>
        }
      />

      {/* Overview Metric Strip */}
      <section aria-label="Fair Price Guide overview metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Reference Benchmarks
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {benchmarks.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Across {cities.length} destination(s)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Fare Schedules
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {fareRules.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Configurable transport rules
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Scam Advisories
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {scamGuides.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Searchable awareness guides
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              My Submissions
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {myReports.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Moderated community reports
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Primary Action: Fair Price Checker */}
      <section aria-labelledby="price-checker-heading" className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle id="price-checker-heading" className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Interactive Fair Price Checker
            </CardTitle>
            <CardDescription>
              Rule-based comparison between a quoted price and our stored reference band using category-specific tolerances.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCheckPrice} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Destination (City, Country)"
                  value={selectedLocation}
                  onChange={(e) => {
                    setSelectedLocation(e.target.value);
                    setSelectedItemId('');
                    setResult(null);
                  }}
                >
                  {cities.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Service Category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setSelectedItemId('');
                    setResult(null);
                  }}
                >
                  {PRICE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} (±{c.tolerancePct}% tolerance)
                    </option>
                  ))}
                </Select>
              </div>

              {matchingBenchmarks.length > 0 ? (
                <Select
                  label="Reference Item / Service"
                  value={activeBenchmark?.id || ''}
                  onChange={(e) => {
                    setSelectedItemId(e.target.value);
                    const found = matchingBenchmarks.find((b) => b.id === e.target.value);
                    if (found) setCurrency(found.currency);
                    setResult(null);
                  }}
                >
                  {matchingBenchmarks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.item_name} ({formatCurrency(b.typical_price, b.currency)} {b.unit})
                    </option>
                  ))}
                </Select>
              ) : (
                <Alert variant="info">
                  No approved benchmark exists yet for <strong>{selectedLocation || 'this destination'}</strong> in{' '}
                  <strong>{PRICE_CATEGORY_MAP[category]?.label || category}</strong>. Checking a quote will honestly report insufficient data.
                </Alert>
              )}

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Quoted Price"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 320"
                  value={quotedPrice}
                  onChange={(e) => setQuotedPrice(e.target.value)}
                />

                <Select
                  label="Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </Select>

                <Input
                  label="Quantity"
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />

                <Input
                  label="Extra Charges"
                  type="number"
                  step="0.01"
                  min="0"
                  value={additionalCharges}
                  onChange={(e) => setAdditionalCharges(e.target.value)}
                />
              </div>

              {activeBenchmark && activeBenchmark.currency !== currency && (
                <Input
                  label={`Optional Manual Rate (1 ${activeBenchmark.currency} = ? ${currency})`}
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  placeholder="Required if no FX rate is loaded"
                  value={manualRate}
                  onChange={(e) => setManualRate(e.target.value)}
                />
              )}

              <Button type="submit">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Check Quote Fairness
              </Button>
            </form>

            {result && (
              <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                {!result.ok ? (
                  <Alert variant="error" title="Could not evaluate quote">
                    {result.message}
                  </Alert>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={result.variant}>{result.label}</Badge>
                      {result.benchmark && (
                        <Badge variant={SOURCE_TYPE_META[result.benchmark.source_type]?.variant || 'neutral'}>
                          {SOURCE_TYPE_META[result.benchmark.source_type]?.label || result.benchmark.source_type}
                        </Badge>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Your Total Quote</p>
                        <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                          {formatCurrency(result.quotedTotal, result.currency)}
                        </p>
                      </div>
                      {result.typicalPrice !== null && (
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Typical Local Price</p>
                          <p className="text-lg font-bold text-brand-700 dark:text-brand-400">
                            {formatCurrency(result.typicalPrice, result.currency)}
                          </p>
                        </div>
                      )}
                      {result.differencePct !== null && (
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Difference</p>
                          <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {result.differenceAmount > 0 ? '+' : ''}
                            {formatCurrency(result.differenceAmount, result.currency)} (
                            {result.differencePct > 0 ? '+' : ''}
                            {result.differencePct.toFixed(1)}%)
                          </p>
                        </div>
                      )}
                    </div>

                    {result.fairMin !== null && result.fairMax !== null && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Expected fair range: <strong>{formatCurrency(result.fairMin, result.currency)}</strong> –{' '}
                        <strong>{formatCurrency(result.fairMax, result.currency)}</strong>
                      </p>
                    )}

                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {result.explanation}
                    </p>

                    {result.benchmark && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Source: {result.benchmark.source_name} · Last verified:{' '}
                        {new Date(result.benchmark.last_verified_at).toLocaleDateString()}
                        {result.usedDemoRate ? ' · Conversion used DEMO FX rate.' : ''}
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Navigation */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Explore Tools</CardTitle>
              <CardDescription>Navigate directly to any Fair Price Guide tool.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {[
                { to: '/modules/fair-price-guide/intelligence', icon: Search, title: 'Local Price Intelligence', desc: 'Search cities, compare benchmarks, inspect sources.' },
                { to: '/modules/fair-price-guide/transport', icon: Car, title: 'Transport Fare Estimator', desc: 'Distance, night surcharge, waiting & toll breakdown.' },
                { to: '/modules/fair-price-guide/scams', icon: ShieldAlert, title: 'Tourist Scam Intelligence', desc: 'Warning signs, avoidance steps & risk levels.' },
                { to: '/modules/fair-price-guide/compare', icon: Scale, title: 'Compare Quotes', desc: 'Compare multiple quotes side-by-side against benchmarks.' },
                { to: '/modules/fair-price-guide/reports', icon: Users, title: 'Community Reports', desc: 'Submit moderated price observations.' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 transition-colors hover:border-brand-400 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-700 dark:text-brand-400" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recently Updated Benchmarks</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentBenchmarks.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">{b.item_name}</p>
                    <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {b.city}, {b.country}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold text-brand-700 dark:text-brand-400">
                      {formatCurrency(b.typical_price, b.currency)}
                    </p>
                    <p className="text-[11px] text-slate-500">{b.is_demo ? 'DEMO' : b.source_type}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
