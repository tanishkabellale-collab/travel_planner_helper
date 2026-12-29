import { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { formatCurrency } from '../../cost-calculator/currencies';
import {
  CONFIDENCE_META,
  PRICE_CATEGORIES,
  PRICE_CATEGORY_MAP,
  SOURCE_TYPE_META,
} from '../constants';
import { useFairPrice } from '../context/FairPriceContext';
import { filterBenchmarks } from '../utils/pricingEngine';

export function LocalPriceIntelligencePage() {
  const { benchmarks } = useFairPrice();
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('updated_desc');

  const countries = useMemo(
    () => [...new Set(benchmarks.map((b) => b.country))].sort(),
    [benchmarks]
  );

  const cities = useMemo(
    () =>
      [...new Set(benchmarks.filter((b) => !country || b.country === country).map((b) => b.city))].sort(),
    [benchmarks, country]
  );

  const filtered = useMemo(
    () => filterBenchmarks(benchmarks, { search, country, city, category, sortBy }),
    [benchmarks, search, country, city, category, sortBy]
  );

  const maxTypicalInView = useMemo(
    () => filtered.reduce((m, b) => (Number(b.max_price) > m ? Number(b.max_price) : m), 0),
    [filtered]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="brand">Price Intelligence</Badge>}
        title="Local Price Intelligence"
        description="Browse destination benchmarks, min/typical/max ranges, source classifications, and confidence levels."
      />

      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              label="Search"
              placeholder="Item, city, source..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              label="Country"
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setCity('');
              }}
            >
              <option value="">All countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select label="City" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {PRICE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
            <Select label="Sort By" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="updated_desc">Recently verified</option>
              <option value="city_asc">City (A–Z)</option>
              <option value="price_asc">Typical price (low–high)</option>
              <option value="price_desc">Typical price (high–low)</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No benchmarks match your filters"
          description="Try clearing search keywords or switching destination and category filters."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((b) => {
            const sourceMeta = SOURCE_TYPE_META[b.source_type] || SOURCE_TYPE_META.curated;
            const confMeta = CONFIDENCE_META[b.confidence] || CONFIDENCE_META.medium;
            const minPct = maxTypicalInView > 0 ? Math.min(100, (Number(b.min_price) / maxTypicalInView) * 100) : 0;
            const spanPct =
              maxTypicalInView > 0
                ? Math.max(4, ((Number(b.max_price) - Number(b.min_price)) / maxTypicalInView) * 100)
                : 10;
            const typPos =
              Number(b.max_price) > Number(b.min_price)
                ? ((Number(b.typical_price) - Number(b.min_price)) /
                    (Number(b.max_price) - Number(b.min_price))) *
                  100
                : 50;

            return (
              <Card key={b.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={sourceMeta.variant}>{sourceMeta.label}</Badge>
                      <Badge variant={confMeta.variant}>{confMeta.label}</Badge>
                    </div>
                    <span className="flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {b.city}, {b.country}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-base">{b.item_name}</CardTitle>
                  <CardDescription>
                    {PRICE_CATEGORY_MAP[b.category]?.label || b.category} · {b.unit}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/50">
                    <div>
                      <p className="text-[11px] uppercase text-slate-500">Min</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {formatCurrency(b.min_price, b.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase text-brand-700 dark:text-brand-400">Typical</p>
                      <p className="text-sm font-bold text-brand-800 dark:text-brand-300">
                        {formatCurrency(b.typical_price, b.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase text-slate-500">Max</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {formatCurrency(b.max_price, b.currency)}
                      </p>
                    </div>
                  </div>

                  {/* Range visualization bar */}
                  <div className="relative h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800" aria-label={`Price range ${b.min_price} to ${b.max_price} ${b.currency}`}>
                    <div
                      className="absolute top-0 h-full rounded-full bg-brand-300 dark:bg-brand-700"
                      style={{ left: `${minPct}%`, width: `${Math.min(100 - minPct, spanPct)}%` }}
                    >
                      <span
                        className="absolute -top-0.5 h-3 w-1.5 -translate-x-1/2 rounded-full bg-brand-800 dark:bg-brand-300"
                        style={{ left: `${Math.min(100, Math.max(0, typPos))}%` }}
                      />
                    </div>
                  </div>

                  {b.notes && (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{b.notes}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <span>
                      Source:{' '}
                      {b.source_url ? (
                        <a href={b.source_url} target="_blank" rel="noopener noreferrer" className="underline">
                          {b.source_name}
                        </a>
                      ) : (
                        b.source_name
                      )}
                    </span>
                    <span>Verified: {new Date(b.last_verified_at).toLocaleDateString()}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
