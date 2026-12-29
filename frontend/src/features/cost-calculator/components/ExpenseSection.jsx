import { useState } from 'react';
import { Pencil, Plus, ReceiptText, Sparkles, Trash2 } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { calculateExpenseLine, resolveTravellerMetrics } from '../calculationEngine';
import {
  CATEGORY_PRESETS_BY_SECTION,
  EXPENSE_SECTION_OPTIONS,
  HIDDEN_COST_TEMPLATES,
} from '../constants';
import { SUPPORTED_CURRENCIES, formatCurrency } from '../currencies';
import { calculateTripDays, validateExpenseItem } from '../validators';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

function makeInitialExpense(section, primaryCurrency) {
  const defaultSection = section || 'food';
  const presets = CATEGORY_PRESETS_BY_SECTION[defaultSection] || CATEGORY_PRESETS_BY_SECTION.other;
  return {
    section: defaultSection,
    category: presets[0] || 'General',
    title: '',
    expense_date: '',
    unit_amount: '',
    quantity: '1',
    charge_type: 'fixed',
    billing_cycle: defaultSection === 'food' ? 'per_day' : 'one_time',
    pricing_scope: defaultSection === 'food' ? 'per_person' : 'group',
    taxes: '0',
    fees: '0',
    actual_amount: '',
    currency: primaryCurrency || 'INR',
    is_estimate: true,
    notes: '',
  };
}

export function ExpenseSection({
  expenses = [],
  activeSection = 'all',
  trip,
  percentageBaseAmount = 0,
  isMutating = false,
  onSave,
  onDelete,
}) {
  const primaryCurrency = trip?.primary_currency || 'INR';
  const tripDays = calculateTripDays(trip?.departure_date, trip?.return_date);
  const travellers = resolveTravellerMetrics(trip);
  const tripDates =
    trip?.departure_date && trip?.return_date
      ? { departure_date: trip.departure_date, return_date: trip.return_date }
      : null;

  const initialSec = activeSection === 'all' ? 'food' : activeSection;
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => makeInitialExpense(initialSec, primaryCurrency));
  const [errors, setErrors] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);

  const visibleExpenses =
    activeSection === 'all'
      ? expenses
      : expenses.filter((e) => e.section === activeSection);

  const sectionMeta = EXPENSE_SECTION_OPTIONS.find((s) => s.value === activeSection);
  const presets = CATEGORY_PRESETS_BY_SECTION[form.section] || CATEGORY_PRESETS_BY_SECTION.other;

  function openNew(presetSection = initialSec) {
    setEditingId(null);
    setForm(makeInitialExpense(presetSection, primaryCurrency));
    setErrors({});
    setFormOpen(true);
  }

  function openEdit(exp) {
    setEditingId(exp.id);
    setForm({
      section: exp.section || 'other',
      category: exp.category || '',
      title: exp.title || '',
      expense_date: exp.expense_date || '',
      unit_amount: String(exp.unit_amount ?? ''),
      quantity: String(exp.quantity ?? 1),
      charge_type: exp.charge_type || 'fixed',
      billing_cycle: exp.billing_cycle || 'one_time',
      pricing_scope: exp.pricing_scope || 'group',
      taxes: String(exp.taxes ?? 0),
      fees: String(exp.fees ?? 0),
      actual_amount: exp.actual_amount ?? '',
      currency: exp.currency || primaryCurrency,
      is_estimate: exp.is_estimate ?? true,
      notes: exp.notes || '',
    });
    setErrors({});
    setFormOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      expense_date: form.expense_date || null,
      unit_amount: Number(form.unit_amount),
      quantity: Number(form.quantity || 1),
      taxes: Number(form.taxes || 0),
      fees: Number(form.fees || 0),
      actual_amount: form.actual_amount === '' ? null : Number(form.actual_amount),
    };
    const nextErrors = validateExpenseItem(payload, tripDates);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    await onSave(payload, editingId);
    setFormOpen(false);
    setEditingId(null);
  }

  async function handleQuickTemplate(tpl) {
    await onSave({
      ...tpl,
      currency: primaryCurrency,
      taxes: 0,
      fees: 0,
      is_estimate: true,
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            {sectionMeta ? sectionMeta.label : 'Trip Expenses & Cost Items'}
          </CardTitle>
          <CardDescription>
            {sectionMeta
              ? sectionMeta.description
              : 'Food, sightseeing, shopping, insurance, hidden charges, emergency reserves, and custom items.'}
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => openNew(initialSec)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Expense
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {(activeSection === 'hidden' || activeSection === 'all') && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-800/60 dark:bg-amber-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-200">
                  Hidden Cost Analyzer Templates (Illustrative Estimates — Always Editable)
                </p>
              </div>
              <Badge variant="warning">Estimate Only</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {HIDDEN_COST_TEMPLATES.map((tpl) => (
                <Button
                  key={tpl.title}
                  size="sm"
                  variant="secondary"
                  disabled={isMutating}
                  onClick={() => handleQuickTemplate(tpl)}
                >
                  + {tpl.category} ({tpl.charge_type === 'percentage' ? `${tpl.unit_amount}%` : `${tpl.unit_amount} ${primaryCurrency}`})
                </Button>
              ))}
            </div>
          </div>
        )}

        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-brand-200 bg-brand-50/40 p-4 dark:border-brand-800/60 dark:bg-brand-950/20"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {editingId ? 'Edit Expense Entry' : 'New Expense Entry'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
              >
                Cancel
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Select
                label="Section"
                value={form.section}
                error={errors.section}
                onChange={(e) => {
                  const nextSec = e.target.value;
                  const nextPresets = CATEGORY_PRESETS_BY_SECTION[nextSec] || ['Custom'];
                  setForm((f) => ({
                    ...f,
                    section: nextSec,
                    category: nextPresets[0],
                  }));
                }}
              >
                {EXPENSE_SECTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>

              <Input
                label="Category"
                required
                list="cost-category-presets"
                placeholder="e.g. Dinner, Entry Tickets, Shopping"
                value={form.category}
                error={errors.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              />
              <datalist id="cost-category-presets">
                {presets.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>

              <Input
                label="Expense Title"
                required
                placeholder="e.g. Daily meals budget or Museum pass"
                value={form.title}
                error={errors.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />

              <Select
                label="Charge Type"
                value={form.charge_type}
                error={errors.chargeType}
                onChange={(e) => setForm((f) => ({ ...f, charge_type: e.target.value }))}
              >
                <option value="fixed">Fixed currency amount</option>
                <option value="percentage">Percentage (%) of fixed subtotal</option>
              </Select>

              <Input
                label={form.charge_type === 'percentage' ? 'Percentage (%)' : 'Unit Amount'}
                type="number"
                step="0.01"
                min="0"
                required
                value={form.unit_amount}
                error={errors.unitAmount}
                onChange={(e) => setForm((f) => ({ ...f, unit_amount: e.target.value }))}
              />

              <Input
                label="Quantity"
                type="number"
                step="0.5"
                min="0.1"
                required
                value={form.quantity}
                error={errors.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
              />

              <Select
                label="Pricing Scope"
                value={form.pricing_scope}
                error={errors.pricingScope}
                onChange={(e) => setForm((f) => ({ ...f, pricing_scope: e.target.value }))}
              >
                <option value="group">Shared group expense</option>
                <option value="per_person">Per-person ({travellers.total} traveller(s))</option>
              </Select>

              <Select
                label="Billing Cycle"
                value={form.billing_cycle}
                error={errors.billingCycle}
                onChange={(e) => setForm((f) => ({ ...f, billing_cycle: e.target.value }))}
              >
                <option value="one_time">One-time charge</option>
                <option value="per_day">Per-day ({tripDays} days)</option>
              </Select>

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

              <Input
                label="Taxes"
                type="number"
                step="0.01"
                min="0"
                value={form.taxes}
                error={errors.taxes}
                onChange={(e) => setForm((f) => ({ ...f, taxes: e.target.value }))}
              />

              <Input
                label="Additional Fees"
                type="number"
                step="0.01"
                min="0"
                value={form.fees}
                error={errors.fees}
                onChange={(e) => setForm((f) => ({ ...f, fees: e.target.value }))}
              />

              <Input
                label="Expense Date (Optional)"
                type="date"
                value={form.expense_date}
                error={errors.expenseDate}
                onChange={(e) => setForm((f) => ({ ...f, expense_date: e.target.value }))}
              />

              <Input
                label="Actual Spent (Optional)"
                type="number"
                step="0.01"
                min="0"
                placeholder="Leave blank if planned estimate"
                value={form.actual_amount}
                error={errors.actualAmount}
                onChange={(e) => setForm((f) => ({ ...f, actual_amount: e.target.value }))}
              />

              <Input
                label="Notes"
                placeholder="Optional note or fee assumption"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />

              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(form.is_estimate)}
                    onChange={(e) => setForm((f) => ({ ...f, is_estimate: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-brand-700"
                  />
                  Mark as estimate
                </label>
              </div>
            </div>

            {form.section === 'hidden' && (
              <Alert variant="info">
                Hidden charges added here are tracked transparently under Hidden Fees & Charges and remain fully editable.
              </Alert>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={isMutating}>
                {editingId ? 'Save Expense Changes' : 'Add Expense'}
              </Button>
            </div>
          </form>
        )}

        {visibleExpenses.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No expense items in this section"
            description="Add daily food allowances, sightseeing tickets, insurance, shopping, or hidden charges."
            className="py-10"
          />
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {visibleExpenses.map((exp) => {
              const line = calculateExpenseLine(
                { ...exp, currency: exp.currency || primaryCurrency },
                { tripDays, travellers, percentageBaseAmount, tripDates }
              );
              return (
                <div
                  key={exp.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="brand">{exp.category}</Badge>
                      <Badge variant="neutral">
                        {exp.pricing_scope === 'per_person' ? 'Per-person' : 'Group'} ·{' '}
                        {exp.billing_cycle === 'per_day' ? 'Per-day' : 'One-time'}
                      </Badge>
                      <Badge variant={exp.is_estimate === false ? 'success' : 'warning'}>
                        {exp.is_estimate === false ? 'Actual' : 'Estimate'}
                      </Badge>
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{exp.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {exp.charge_type === 'percentage'
                        ? `${exp.unit_amount}% × ${exp.quantity}`
                        : `${formatCurrency(exp.unit_amount, exp.currency || primaryCurrency)} × ${exp.quantity}`}
                      {exp.notes ? ` · ${exp.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {line.ok ? formatCurrency(line.total, line.currency) : 'Invalid'}
                      </p>
                      {line.actual !== null && (
                        <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          Actual: {formatCurrency(line.actual, line.currency)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${exp.title}`}
                        onClick={() => openEdit(exp)}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${exp.title}`}
                        onClick={() => setPendingDelete(exp)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <ConfirmDeleteModal
        isOpen={Boolean(pendingDelete)}
        title="Delete expense item"
        description={`Remove "${pendingDelete?.title}" from this trip?`}
        isLoading={isMutating}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) {
            await onDelete(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />
    </Card>
  );
}
