import { useMemo, useState } from 'react';
import { CalendarCheck, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { formatCurrency } from '../../cost-calculator/currencies';
import {
  BOOKING_CATEGORIES,
  BOOKING_STATUS_LIST,
  filterBookings,
  getUpcomingCancellationDeadlines,
  validateBooking,
} from '../utils/bookings';

export function BookingsManagerCard({
  bookings = [],
  primaryCurrency = 'INR',
  onAddBooking,
  onDeleteBooking,
}) {
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    category: 'hotel',
    provider: '',
    confirmation_number: '',
    travel_date: '',
    amount: '0',
    currency: primaryCurrency,
    booking_status: 'planned',
    payment_status: 'pending',
    cancellation_deadline: '',
    booking_url: '',
    notes: '',
  });

  const filtered = useMemo(
    () => filterBookings(bookings, { search, category: filterCategory, status: filterStatus }),
    [bookings, search, filterCategory, filterStatus]
  );

  const deadlines = useMemo(() => getUpcomingCancellationDeadlines(bookings), [bookings]);

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validateBooking({ ...form, amount: Number(form.amount) });
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    onAddBooking({
      ...form,
      id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      amount: Number(form.amount || 0),
    });
    setForm({
      category: 'hotel',
      provider: '',
      confirmation_number: '',
      travel_date: '',
      amount: '0',
      currency: primaryCurrency,
      booking_status: 'planned',
      payment_status: 'pending',
      cancellation_deadline: '',
      booking_url: '',
      notes: '',
    });
    setFormOpen(false);
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Bookings &amp; Reservations Organiser
          </CardTitle>
          <CardDescription>
            Organiser only — does not execute live hotel, flight, or restaurant reservations.
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => setFormOpen((o) => !o)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Booking
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {deadlines.length > 0 && (
          <Alert variant="warning" title="Upcoming cancellation deadlines">
            {deadlines.map((d) => `${d.provider} (${d.cancellation_deadline})`).join(' · ')}
          </Alert>
        )}

        {formOpen && (
          <form onSubmit={handleSubmit} className="grid gap-3 rounded-xl border border-brand-200 bg-brand-50/40 p-4 sm:grid-cols-2 lg:grid-cols-3 dark:border-brand-800/60 dark:bg-brand-950/20">
            <Select label="Category" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
              {BOOKING_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </Select>
            <Input label="Provider / Venue" required value={form.provider} error={errors.provider} onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))} />
            <Input label="Confirmation #" value={form.confirmation_number} onChange={(e) => setForm((f) => ({ ...f, confirmation_number: e.target.value }))} />
            <Input label="Travel Date" type="date" value={form.travel_date} onChange={(e) => setForm((f) => ({ ...f, travel_date: e.target.value }))} />
            <Input label="Amount" type="number" min="0" step="0.01" value={form.amount} error={errors.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
            <Select label="Booking Status" value={form.booking_status} onChange={(e) => setForm((f) => ({ ...f, booking_status: e.target.value }))}>
              {BOOKING_STATUS_LIST.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </Select>
            <Input label="Cancellation Deadline" type="date" value={form.cancellation_deadline} onChange={(e) => setForm((f) => ({ ...f, cancellation_deadline: e.target.value }))} />
            <Input label="Provider URL (Optional)" type="url" placeholder="https://..." value={form.booking_url} error={errors.bookingUrl} onChange={(e) => setForm((f) => ({ ...f, booking_url: e.target.value }))} />
            <div className="flex items-end justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Save Booking</Button>
            </div>
          </form>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <Input label="Search Bookings" placeholder="Provider, confirmation #..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select label="Category Filter" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
            <option value="">All categories</option>
            {BOOKING_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </Select>
          <Select label="Status Filter" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">All statuses</option>
            {BOOKING_STATUS_LIST.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No reservations recorded"
            description="Track flights, hotels, trains, restaurants, and cancellation deadlines here."
            className="py-8"
          />
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {filtered.map((b) => {
              const statusMeta = BOOKING_STATUS_LIST.find((s) => s.value === b.booking_status) || BOOKING_STATUS_LIST[0];
              return (
                <div key={b.id} className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      <Badge variant="neutral" className="capitalize">{b.category}</Badge>
                      {b.confirmation_number && (
                        <span className="font-mono text-xs text-slate-500">#{b.confirmation_number}</span>
                      )}
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{b.provider}</p>
                    <p className="text-xs text-slate-500">
                      {b.travel_date || 'No date'}
                      {b.cancellation_deadline ? ` · Free cancel by ${b.cancellation_deadline}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {formatCurrency(b.amount || 0, b.currency || primaryCurrency)}
                    </span>
                    {b.booking_url && (
                      <a href={b.booking_url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${b.provider}`} className="text-brand-700 hover:text-brand-800 dark:text-brand-400">
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                    <button type="button" aria-label={`Delete ${b.provider}`} onClick={() => onDeleteBooking(b.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
