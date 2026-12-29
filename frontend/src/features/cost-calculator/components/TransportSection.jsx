import { useState } from 'react';
import { Pencil, Plane, Plus, Trash2 } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { calculateTransportLine } from '../calculationEngine';
import { TRANSPORT_MODE_OPTIONS } from '../constants';
import { SUPPORTED_CURRENCIES, formatCurrency } from '../currencies';
import { validateTransportItem } from '../validators';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

function makeInitialForm(primaryCurrency, defaultPassengers = 1) {
  return {
    transport_mode: 'flight',
    provider: '',
    origin: '',
    destination: '',
    base_price: '',
    taxes: '0',
    additional_charges: '0',
    passengers: String(defaultPassengers || 1),
    pricing_scope: 'per_person',
    actual_amount: '',
    currency: primaryCurrency || 'INR',
    is_estimate: true,
  };
}

export function TransportSection({
  transports = [],
  primaryCurrency = 'INR',
  defaultPassengers = 1,
  isMutating = false,
  onSave,
  onDelete,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => makeInitialForm(primaryCurrency, defaultPassengers));
  const [errors, setErrors] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);

  function openNew() {
    setEditingId(null);
    setForm(makeInitialForm(primaryCurrency, defaultPassengers));
    setErrors({});
    setFormOpen(true);
  }

  function openEdit(item) {
    setEditingId(item.id);
    setForm({
      transport_mode: item.transport_mode || 'flight',
      provider: item.provider || '',
      origin: item.origin || '',
      destination: item.destination || '',
      base_price: String(item.base_price ?? ''),
      taxes: String(item.taxes ?? 0),
      additional_charges: String(item.additional_charges ?? 0),
      passengers: String(item.passengers ?? 1),
      pricing_scope: item.pricing_scope || 'per_person',
      actual_amount: item.actual_amount ?? '',
      currency: item.currency || primaryCurrency,
      is_estimate: item.is_estimate ?? true,
    });
    setErrors({});
    setFormOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      base_price: Number(form.base_price),
      taxes: Number(form.taxes || 0),
      additional_charges: Number(form.additional_charges || 0),
      passengers: Number(form.passengers || 1),
      actual_amount: form.actual_amount === '' ? null : Number(form.actual_amount),
    };
    const nextErrors = validateTransportItem(payload);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    await onSave(payload, editingId);
    setFormOpen(false);
    setEditingId(null);
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Plane className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Transportation & Local Transit
          </CardTitle>
          <CardDescription>
            Flights, trains, buses, taxis, rental cars, airport transfers, and local public transport.
          </CardDescription>
        </div>
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Transport
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-brand-200 bg-brand-50/40 p-4 dark:border-brand-800/60 dark:bg-brand-950/20"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {editingId ? 'Edit Transport Entry' : 'New Transport Entry'}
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
                label="Transport Mode"
                value={form.transport_mode}
                error={errors.transportMode}
                onChange={(e) => setForm((f) => ({ ...f, transport_mode: e.target.value }))}
              >
                {TRANSPORT_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({opt.group === 'local' ? 'Local' : 'Inter-city'})
                  </option>
                ))}
              </Select>

              <Input
                label="Provider / Description"
                required
                placeholder="e.g. IndiGo 6E-312 or Metro Pass"
                value={form.provider}
                error={errors.provider}
                onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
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

              <Input
                label="Starting Location"
                placeholder="Origin city or airport"
                value={form.origin}
                onChange={(e) => setForm((f) => ({ ...f, origin: e.target.value }))}
              />

              <Input
                label="Destination"
                placeholder="Arrival city or station"
                value={form.destination}
                onChange={(e) => setForm((f) => ({ ...f, destination: e.target.value }))}
              />

              <Select
                label="Pricing Scope"
                value={form.pricing_scope}
                error={errors.pricingScope}
                onChange={(e) => setForm((f) => ({ ...f, pricing_scope: e.target.value }))}
              >
                <option value="per_person">Per passenger (multiplied)</option>
                <option value="group">Shared group total</option>
              </Select>

              <Input
                label="Base Price"
                type="number"
                step="0.01"
                min="0"
                required
                value={form.base_price}
                error={errors.basePrice}
                onChange={(e) => setForm((f) => ({ ...f, base_price: e.target.value }))}
              />

              <Input
                label="Passengers"
                type="number"
                min="1"
                max="100"
                required
                value={form.passengers}
                error={errors.passengers}
                onChange={(e) => setForm((f) => ({ ...f, passengers: e.target.value }))}
              />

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
                label="Additional Charges / Baggage"
                type="number"
                step="0.01"
                min="0"
                value={form.additional_charges}
                error={errors.additionalCharges}
                onChange={(e) => setForm((f) => ({ ...f, additional_charges: e.target.value }))}
              />

              <Input
                label="Actual Paid (Optional)"
                type="number"
                step="0.01"
                min="0"
                placeholder="Leave blank if estimate"
                value={form.actual_amount}
                error={errors.actualAmount}
                onChange={(e) => setForm((f) => ({ ...f, actual_amount: e.target.value }))}
              />

              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(form.is_estimate)}
                    onChange={(e) => setForm((f) => ({ ...f, is_estimate: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-brand-700"
                  />
                  Mark as illustrative estimate
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={isMutating}>
                {editingId ? 'Save Changes' : 'Add Transport Entry'}
              </Button>
            </div>
          </form>
        )}

        {transports.length === 0 ? (
          <EmptyState
            icon={Plane}
            title="No transport entries yet"
            description="Add flights, trains, buses, airport transfers, or local transit passes to estimate travel fares."
            className="py-10"
          />
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {transports.map((item) => {
              const line = calculateTransportLine({ ...item, currency: item.currency || primaryCurrency });
              const modeMeta = TRANSPORT_MODE_OPTIONS.find((m) => m.value === item.transport_mode);
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={modeMeta?.group === 'local' ? 'neutral' : 'brand'}>
                        {modeMeta?.label || item.transport_mode}
                      </Badge>
                      <Badge variant={item.is_estimate === false ? 'success' : 'warning'}>
                        {item.is_estimate === false ? 'Confirmed' : 'Estimate'}
                      </Badge>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {item.pricing_scope === 'per_person' ? `${item.passengers} pax` : 'Shared group'}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{item.provider}</p>
                    {(item.origin || item.destination) && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.origin || '—'} → {item.destination || '—'}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {line.ok ? formatCurrency(line.total, line.currency) : 'Invalid'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Base {formatCurrency(line.base, line.currency)} · Taxes {formatCurrency(line.taxes, line.currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${item.provider}`}
                        onClick={() => openEdit(item)}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${item.provider}`}
                        onClick={() => setPendingDelete(item)}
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
        title="Delete transport entry"
        description={`Remove "${pendingDelete?.provider}" from this trip?`}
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
