import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2, Users } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { SUPPORTED_CURRENCIES, formatCurrency } from '../../cost-calculator/currencies';
import { PRICE_CATEGORIES, PRICE_CATEGORY_MAP } from '../constants';
import { useFairPrice } from '../context/FairPriceContext';
import { validateCommunityReport } from '../utils/validators';

function makeInitialForm() {
  return {
    country: 'India',
    city: '',
    category: 'food_beverages',
    itemName: '',
    amountPaid: '',
    currency: 'INR',
    observedDate: new Date().toISOString().slice(0, 10),
    locationNote: '',
    description: '',
    evidenceUrl: '',
  };
}

export function CommunityReportsPage() {
  const {
    myReports,
    canPersistReports,
    isSubmitting,
    submitReport,
    deleteReport,
  } = useFairPrice();

  const [form, setForm] = useState(makeInitialForm);
  const [errors, setErrors] = useState({});

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validateCommunityReport(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    try {
      await submitReport(form);
      setForm(makeInitialForm());
    } catch {
      // Action error is surfaced via FairPriceShell alert.
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="warning">Moderated Submissions</Badge>}
        title="Community Price Reports"
        description="Submit real prices you paid to help improve future curated benchmarks. Submissions are reviewed before use."
      />

      <Alert variant="info" title="Moderation safeguard">
        Community submissions are stored with status <strong>pending / awaiting_review</strong>. Travellers cannot approve or verify their own reports, and unverified reports are never mixed automatically into verified benchmarks.
      </Alert>

      {!canPersistReports && (
        <Alert variant="warning" title="Sign in required">
          Submitting and managing personal price reports requires Supabase configuration and an authenticated account.{' '}
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to submit reports.
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Submit Price Observation
            </CardTitle>
            <CardDescription>
              Include clear item details, amount paid, currency, and date observed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Country"
                  required
                  value={form.country}
                  error={errors.country}
                  onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                />
                <Input
                  label="City"
                  required
                  placeholder="e.g. Mumbai"
                  value={form.city}
                  error={errors.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                />
                <Select
                  label="Category"
                  value={form.category}
                  error={errors.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {PRICE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Date Observed"
                  type="date"
                  required
                  value={form.observedDate}
                  error={errors.observedDate}
                  onChange={(e) => setForm((f) => ({ ...f, observedDate: e.target.value }))}
                />
              </div>

              <Input
                label="Item / Service"
                required
                placeholder="e.g. Prepaid airport taxi to Baga Beach"
                value={form.itemName}
                error={errors.itemName}
                onChange={(e) => setForm((f) => ({ ...f, itemName: e.target.value }))}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Amount Paid"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.amountPaid}
                  error={errors.amountPaid}
                  onChange={(e) => setForm((f) => ({ ...f, amountPaid: e.target.value }))}
                />
                <Select
                  label="Currency"
                  value={form.currency}
                  error={errors.currency}
                  onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
              </div>

              <Input
                label="Location / Neighborhood (Optional)"
                placeholder="e.g. Terminal 2 Arrivals"
                value={form.locationNote}
                onChange={(e) => setForm((f) => ({ ...f, locationNote: e.target.value }))}
              />

              <Input
                label="Description (Optional)"
                placeholder="Was it daytime, AC, round-trip, or including tolls?"
                value={form.description}
                error={errors.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />

              <Input
                label="Evidence URL (Optional)"
                type="url"
                placeholder="https://..."
                value={form.evidenceUrl}
                error={errors.evidenceUrl}
                onChange={(e) => setForm((f) => ({ ...f, evidenceUrl: e.target.value }))}
              />

              <Button type="submit" isLoading={isSubmitting} disabled={!canPersistReports}>
                <Send className="h-4 w-4" aria-hidden="true" />
                Submit for Review
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              My Submitted Reports
            </CardTitle>
            <CardDescription>
              Only pending reports belonging to your account can be deleted.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {myReports.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No reports submitted yet"
                description={
                  canPersistReports
                    ? 'Submit a price observation to track its moderation status here.'
                    : 'Sign in with Supabase configured to submit and view your reports.'
                }
                className="py-10"
              />
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {myReports.map((r) => (
                  <div key={r.id} className="flex items-start justify-between gap-3 p-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'warning'}>
                          {r.status}
                        </Badge>
                        <Badge variant="neutral">{r.moderation_status}</Badge>
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{r.item_name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {r.city}, {r.country} · {PRICE_CATEGORY_MAP[r.category]?.label || r.category} · {r.observed_date}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {formatCurrency(r.amount_paid, r.currency)}
                      </span>
                      {r.status === 'pending' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete report ${r.item_name}`}
                          onClick={() => deleteReport(r.id)}
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
