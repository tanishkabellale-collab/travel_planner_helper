import { useMemo, useState } from 'react';
import { ExternalLink, Info, Landmark, RefreshCw, TrendingUp } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Select } from '../../../components/ui/Select';
import { Spinner } from '../../../components/ui/Spinner';

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatPeriod(year, month) {
  const m = Number(month);
  const label = Number.isInteger(m) && m >= 1 && m <= 12 ? MONTH_LABELS[m - 1] : String(month);
  return `${label} ${year}`;
}

function getSyncBadgeVariant(status) {
  if (status === 'succeeded') return 'success';
  if (status === 'partial') return 'warning';
  if (status === 'failed') return 'danger';
  return 'neutral';
}

export function OfficialCpiCard({
  records = [],
  latestSync = null,
  isLoading = false,
  error = null,
  isSupabaseConfigured = true,
  onRetry,
}) {
  const baseYears = useMemo(
    () => [...new Set(records.map((r) => String(r.base_year)).filter(Boolean))].sort().reverse(),
    [records]
  );

  const [selectedBaseYear, setSelectedBaseYear] = useState('');
  const [selectedState, setSelectedState] = useState('');

  const activeBaseYear = baseYears.includes(selectedBaseYear)
    ? selectedBaseYear
    : baseYears[0] || '';

  // Never mix incompatible CPI base years in the same view.
  const baseYearRecords = useMemo(
    () =>
      activeBaseYear
        ? records.filter((r) => String(r.base_year) === activeBaseYear)
        : records,
    [records, activeBaseYear]
  );

  const states = useMemo(
    () => [...new Set(baseYearRecords.map((r) => r.state_name).filter(Boolean))].sort(),
    [baseYearRecords]
  );

  const activeState = states.includes(selectedState)
    ? selectedState
    : states.includes('All India')
      ? 'All India'
      : states[0] || '';

  const filteredRecords = useMemo(
    () =>
      activeState
        ? baseYearRecords.filter((r) => r.state_name === activeState)
        : baseYearRecords,
    [baseYearRecords, activeState]
  );

  const latestRecord = filteredRecords[0] || null;
  const recentRows = filteredRecords.slice(0, 6);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Landmark className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              <CardTitle>Official Price-Level Context (CPI)</CardTitle>
              <Badge variant="brand">Official Statistic</Badge>
            </div>
            <CardDescription className="mt-1">
              Consumer Price Index &amp; inflation indicator published by MoSPI / NSO (e-Sankhyiki), stored in Supabase PostgreSQL.
            </CardDescription>
          </div>

          <a
            href="https://esankhyiki.mospi.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-50 dark:border-slate-700 dark:text-brand-400 dark:hover:bg-brand-950/40"
          >
            Source: MoSPI e-Sankhyiki
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <Alert variant="info">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Economic indicator only:</strong> CPI measures retail price trends across a basket of goods and services. It is <strong>not</strong> a live hotel, restaurant, flight, or transport quotation.
            </span>
          </div>
        </Alert>

        {isLoading ? (
          <div className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 py-10 dark:border-slate-800">
            <Spinner size="md" />
            <span className="text-sm text-slate-600 dark:text-slate-400">
              Loading official CPI reference data...
            </span>
          </div>
        ) : !isSupabaseConfigured ? (
          <EmptyState
            icon={Landmark}
            title="Supabase not configured for official CPI data"
            description="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, apply the additive CPI migration, and run the sync-mospi-cpi Edge Function to display official MoSPI indicators."
            className="py-8"
          />
        ) : error ? (
          <ErrorState
            title="Unable to load official CPI data"
            description={error}
            onRetry={onRetry}
            className="py-8"
          />
        ) : records.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="No official CPI records synchronized yet"
            description="Run the sync-mospi-cpi Supabase Edge Function with MoSPI credentials to ingest verified official CPI records."
            className="py-8"
          />
        ) : (
          <div className="space-y-4">
            {/* Filters */}
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-lg">
              <Select
                label="CPI Base Year"
                value={activeBaseYear}
                onChange={(e) => setSelectedBaseYear(e.target.value)}
                hint="Base years are kept separate for accuracy."
              >
                {baseYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr} = 100
                  </option>
                ))}
              </Select>

              <Select
                label="State / Region"
                value={activeState}
                onChange={(e) => setSelectedState(e.target.value)}
              >
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>

            {/* Latest KPI Snapshot */}
            {latestRecord && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Latest CPI Index
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {Number(latestRecord.index_value).toFixed(2)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Base {latestRecord.base_year}=100 · {latestRecord.sector}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Inflation (YoY)
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-brand-700 dark:text-brand-400">
                    {latestRecord.inflation_pct !== null && latestRecord.inflation_pct !== undefined
                      ? `${Number(latestRecord.inflation_pct).toFixed(2)}%`
                      : 'N/A'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Category: {latestRecord.group_code}
                    {latestRecord.subgroup_code ? ` / ${latestRecord.subgroup_code}` : ''}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Reporting Period
                  </p>
                  <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100">
                    {formatPeriod(latestRecord.year, latestRecord.month)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {latestRecord.state_name}
                  </p>
                </div>
              </div>
            )}

            {/* Recent Series Rows */}
            {recentRows.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Period</th>
                      <th className="px-4 py-2.5">Region</th>
                      <th className="px-4 py-2.5">Sector</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5 text-right">Index</th>
                      <th className="px-4 py-2.5 text-right">Inflation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {recentRows.map((row) => (
                      <tr key={row.id || `${row.series}-${row.year}-${row.month}-${row.state_code}-${row.group_code}-${row.subgroup_code}`}>
                        <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                          {formatPeriod(row.year, row.month)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                          {row.state_name}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                          {row.sector}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                          {row.group_code}
                          {row.subgroup_code ? ` / ${row.subgroup_code}` : ''}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                          {Number(row.index_value).toFixed(2)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right text-slate-700 dark:text-slate-300">
                          {row.inflation_pct !== null && row.inflation_pct !== undefined
                            ? `${Number(row.inflation_pct).toFixed(2)}%`
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Attribution & Sync Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>
                Source: {latestRecord?.source_name || 'MoSPI / NSO (e-Sankhyiki)'} · Attribution required under NDSAP.
              </span>
              <span className="inline-flex items-center gap-2">
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                {latestSync ? (
                  <>
                    <Badge variant={getSyncBadgeVariant(latestSync.status)}>
                      Sync: {latestSync.status}
                    </Badge>
                    <span>
                      Last sync:{' '}
                      {new Date(latestSync.finished_at || latestSync.started_at).toLocaleString()}
                    </span>
                  </>
                ) : (
                  <span>
                    Last fetched:{' '}
                    {latestRecord?.fetched_at
                      ? new Date(latestRecord.fetched_at).toLocaleString()
                      : 'Unavailable'}
                  </span>
                )}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
