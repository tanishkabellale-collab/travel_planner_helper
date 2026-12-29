import { useState } from 'react';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { calculateAccommodationLine } from '../calculationEngine';
import { SUPPORTED_CURRENCIES, formatCurrency } from '../currencies';
import { validateAccommodationItem } from '../validators';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

function makeInitialStay(trip, primaryCurrency) {
  return {
    property_name: '',
    check_in_date: trip?.departure_date || '',
    check_out_date: trip?.return_date || '',
    rooms: '1',
    price_per_night: '',
    cleaning_fee: '0',
    taxes: '0',
    service_charges: '0',
    actual_amount: '',
    currency: primaryCurrency || 'INR',
    is_estimate: true,
  };
}

export function AccommodationSection({
  accommodations = [],
  trip,
  primaryCurrency = 'INR',
  isMutating = false,
  onSave,
  onDelete,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => makeInitialStay(trip, primaryCurrency));
  const [errors, setErrors] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);

  const tripDates =
    trip?.departure_date && trip?.return_date
      ? { departure_date: trip.departure_date, return_date: trip.return_date }
      : null;

  function openNew() {
    setEditingId(null);
    setForm(makeInitialStay(trip, primaryCurrency));
    setErrors({});
    setFormOpen(true);
  }

  function openEdit(stay) {
    setEditingId(stay.id);
    setForm({
      property_name: stay.property_name || '',
      check_in_date: stay.check_in_date || '',
      check_out_date: stay.check_out_date || '',
      rooms: String(stay.rooms ?? 1),
      price_per_night: String(stay.price_per_night ?? ''),
      cleaning_fee: String(stay.cleaning_fee ?? 0),
      taxes: String(stay.taxes ?? 0),
      service_charges: String(stay.service_charges ?? 0),
      actual_amount: stay.actual_amount ?? '',
      currency: stay.currency || primaryCurrency,
      is_estimate: stay.is_estimate ?? true,
    });
    setErrors({});
    setFormOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      rooms: Number(form.rooms || 1),
      price_per_night: Number(form.price_per_night),
      cleaning_fee: Number(form.cleaning_fee || 0),
      taxes: Number(form.taxes || 0),
      service_charges: Number(form.service_charges || 0),
      actual_amount: form.actual_amount === '' ? null : Number(form.actual_amount),
    };
    const nextErrors = validateAccommodationItem(payload, tripDates);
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
            <Building2 className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Accommodation Stays
          </CardTitle>
          <CardDescription>
            Hotels, apartments, hostels, and resorts with per-night room totals, cleaning fees, taxes, and service charges.
          </CardDescription>
        </div>
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Stay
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
                {editingId ? 'Edit Accommodation Stay' : 'New Accommodation Stay'}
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
              <Input
                label="Property Name"
                required
                placeholder="e.g. Shinjuku Granbell Hotel"
                value={form.property_name}
                error={errors.propertyName}
                onChange={(e) => setForm((f) => ({ ...f, property_name: e.target.value }))}
              />

              <Input
                label="Check-in Date"
                type="date"
                required
                value={form.check_in_date}
                error={errors.checkInDate}
                onChange={(e) => setForm((f) => ({ ...f, check_in_date: e.target.value }))}
              />

              <Input
                label="Check-out Date"
                type="date"
                required
                value={form.check_out_date}
                error={errors.checkOutDate}
                onChange={(e) => setForm((f) => ({ ...f, check_out_date: e.target.value }))}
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
                label="Rooms"
                type="number"
                min="1"
                max="50"
                required
                value={form.rooms}
                error={errors.rooms}
                onChange={(e) => setForm((f) => ({ ...f, rooms: e.target.value }))}
              />

              <Input
                label="Price Per Night"
                type="number"
                step="0.01"
                min="0"
                required
                value={form.price_per_night}
                error={errors.pricePerNight}
                onChange={(e) => setForm((f) => ({ ...f, price_per_night: e.target.value }))}
              />

              <Input
                label="Cleaning Fee"
                type="number"
                step="0.01"
                min="0"
                value={form.cleaning_fee}
                error={errors.cleaningFee}
                onChange={(e) => setForm((f) => ({ ...f, cleaning_fee: e.target.value }))}
              />

              <Input
                label="Taxes / Resort Levy"
                type="number"
                step="0.01"
                min="0"
                value={form.taxes}
                error={errors.taxes}
                onChange={(e) => setForm((f) => ({ ...f, taxes: e.target.value }))}
              />

              <Input
                label="Service Charges"
                type="number"
                step="0.01"
                min="0"
                value={form.service_charges}
                error={errors.serviceCharges}
                onChange={(e) => setForm((f) => ({ ...f, service_charges: e.target.value }))}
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
                {editingId ? 'Save Stay Changes' : 'Add Stay'}
              </Button>
            </div>
          </form>
        )}

        {accommodations.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No accommodation stays added"
            description="Add hotels or rentals to automatically compute nights, rooms, cleaning fees, and lodging taxes."
            className="py-10"
          />
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {accommodations.map((stay) => {
              const line = calculateAccommodationLine(
                { ...stay, currency: stay.currency || primaryCurrency },
                tripDates
              );
              return (
                <div
                  key={stay.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="brand">
                        {line.ok ? `${line.nights} night(s) × ${stay.rooms} room(s)` : 'Check dates'}
                      </Badge>
                      <Badge variant={stay.is_estimate === false ? 'success' : 'warning'}>
                        {stay.is_estimate === false ? 'Confirmed' : 'Estimate'}
                      </Badge>
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {stay.property_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {stay.check_in_date} → {stay.check_out_date}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {line.ok ? formatCurrency(line.total, line.currency) : 'Invalid dates'}
                      </p>
                      {line.ok && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Room {formatCurrency(line.base, line.currency)} · Fees {formatCurrency(line.fees, line.currency)} · Tax {formatCurrency(line.taxes, line.currency)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${stay.property_name}`}
                        onClick={() => openEdit(stay)}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${stay.property_name}`}
                        onClick={() => setPendingDelete(stay)}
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
        title="Delete accommodation stay"
        description={`Remove "${pendingDelete?.property_name}" from this trip?`}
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
