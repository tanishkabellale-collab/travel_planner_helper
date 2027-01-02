import { Download, Printer } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { PageHeader } from '../../../components/ui/PageHeader';
import { useCostCalculator } from '../context/CostCalculatorContext';
import { formatCurrency } from '../currencies';
import {
  buildTripReportCsv,
  downloadCsvFile,
  slugifyFilename,
} from '../utils/reportExport';

export function CostReportsPage() {
  const { bundle, calculation, scenarios } = useCostCalculator();
  const currency = calculation.primaryCurrency || bundle.trip?.primary_currency || 'INR';

  function handleDownloadCsv() {
    const csv = buildTripReportCsv({ bundle, calculation });
    downloadCsvFile(slugifyFilename(bundle.trip?.trip_name || 'trip-cost-report'), csv);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Exports"
        title="Trip Cost Reports"
        description="Export a full RFC-4180 CSV breakdown or print a clean summary of your estimated costs, scenarios, and FX disclaimers."
        actions={
          <div className="print:hidden flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print Summary
            </Button>
            <Button onClick={handleDownloadCsv}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Download CSV
            </Button>
          </div>
        }
      />

      {calculation.usesDemoRates && (
        <Alert variant="warning" title="Demonstration exchange-rate disclaimer">
          One or more multi-currency conversions in this report use seeded demonstration exchange rates (illustrative only, not live bank quotes).
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{bundle.trip?.trip_name || 'Unsaved Trip Draft'}</CardTitle>
          <CardDescription>
            {[bundle.trip?.origin_city, bundle.trip?.destination_city, bundle.trip?.destination_country]
              .filter(Boolean)
              .join(' → ') || 'Destination not specified'}{' '}
            · {bundle.trip?.departure_date || '—'} to {bundle.trip?.return_date || '—'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs text-slate-500">Total Estimated Cost</p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {formatCurrency(calculation.grandTotal, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs text-slate-500">Per Person</p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {formatCurrency(calculation.perPersonTotal, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs text-slate-500">Daily Average</p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {formatCurrency(calculation.dailyAverage, currency)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800/60">
                <tr>
                  <th className="px-4 py-2.5">Scenario</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-4 py-2.5 text-right">Per Person</th>
                  <th className="px-4 py-2.5 text-right">Daily Avg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {scenarios.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                      {s.label}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {formatCurrency(s.total, currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {formatCurrency(s.perPerson, currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {formatCurrency(s.dailyAverage, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
