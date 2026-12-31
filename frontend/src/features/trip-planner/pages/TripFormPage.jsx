import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { SUPPORTED_CURRENCIES } from '../../cost-calculator/currencies';
import { TRAVEL_INTERESTS } from '../constants';
import { useTripPlanner } from '../context/TripPlannerContext';
import { validatePlannerTrip } from '../utils/planner';

function buildInitialDates() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 14));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 18));
  return {
    departure_date: start.toISOString().slice(0, 10),
    return_date: end.toISOString().slice(0, 10),
  };
}

export function TripFormPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { trips, saveTrip, isMutating } = useTripPlanner();

  const existing = tripId ? trips.find((t) => t.id === tripId) : null;
  const defaultDates = buildInitialDates();

  const [form, setForm] = useState(() => ({
    trip_name: existing?.trip_name || '',
    origin_city: existing?.origin_city || '',
    destination_country: existing?.destination_country || '',
    destination_city: existing?.destination_city || '',
    departure_date: existing?.departure_date || defaultDates.departure_date,
    return_date: existing?.return_date || defaultDates.return_date,
    adults_count: String(existing?.adults_count ?? 1),
    children_count: String(existing?.children_count ?? 0),
    primary_currency: existing?.primary_currency || 'INR',
    target_budget: String(existing?.target_budget ?? 0),
    travel_style: existing?.travel_style || 'standard',
    interests: Array.isArray(existing?.interests) ? existing.interests : [],
    notes: existing?.notes || '',
    preferred_transport: existing?.preferences?.preferred_transport || '',
    accommodation_preference: existing?.preferences?.accommodation_preference || '',
    pace: existing?.preferences?.pace || 'balanced',
  }));

  const [errors, setErrors] = useState({});

  function toggleInterest(value) {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(value)
        ? prev.interests.filter((v) => v !== value)
        : [...prev.interests, value],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const adults = Number(form.adults_count);
    const children = Number(form.children_count);
    const candidate = {
      ...form,
      adults_count: adults,
      children_count: children,
      travellers_total: adults + children,
      target_budget: Number(form.target_budget),
      preferences: {
        preferred_transport: form.preferred_transport,
        accommodation_preference: form.accommodation_preference,
        pace: form.pace,
      },
    };

    const nextErrors = validatePlannerTrip(candidate);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    try {
      const saved = await saveTrip(candidate, existing?.id || null);
      navigate(`/modules/unified-trip-planner/${saved.id}`);
    } catch {
      // Error surfaced via TripPlannerShell alert.
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="brand">{existing ? 'Edit Trip' : 'New Trip'}</Badge>}
        title={existing ? `Edit: ${existing.trip_name}` : 'Create a New Trip'}
        description="Uses the platform's shared trip & budget schema (travel_trips) so budgets connect seamlessly with the True Cost Calculator."
        actions={
          <Button as={Link} to="/modules/unified-trip-planner" variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Trips
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Trip Details</CardTitle>
          <CardDescription>Required fields are validated before saving.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Trip Name"
                required
                placeholder="e.g. Kyoto Autumn Escape"
                value={form.trip_name}
                error={errors.tripName}
                onChange={(e) => setForm((f) => ({ ...f, trip_name: e.target.value }))}
              />
              <Input
                label="Origin City"
                placeholder="e.g. Mumbai"
                value={form.origin_city}
                onChange={(e) => setForm((f) => ({ ...f, origin_city: e.target.value }))}
              />
              <Input
                label="Destination Country"
                required
                placeholder="e.g. Japan"
                value={form.destination_country}
                error={errors.destinationCountry}
                onChange={(e) => setForm((f) => ({ ...f, destination_country: e.target.value }))}
              />
              <Input
                label="Destination City"
                placeholder="e.g. Tokyo"
                value={form.destination_city}
                onChange={(e) => setForm((f) => ({ ...f, destination_city: e.target.value }))}
              />
              <Input
                label="Departure Date"
                type="date"
                required
                value={form.departure_date}
                error={errors.departureDate}
                onChange={(e) => setForm((f) => ({ ...f, departure_date: e.target.value }))}
              />
              <Input
                label="Return Date"
                type="date"
                required
                value={form.return_date}
                error={errors.returnDate}
                onChange={(e) => setForm((f) => ({ ...f, return_date: e.target.value }))}
              />
              <Input
                label="Adults"
                type="number"
                min="1"
                max="100"
                required
                value={form.adults_count}
                error={errors.adultsCount}
                onChange={(e) => setForm((f) => ({ ...f, adults_count: e.target.value }))}
              />
              <Input
                label="Children"
                type="number"
                min="0"
                max="100"
                value={form.children_count}
                error={errors.childrenCount}
                onChange={(e) => setForm((f) => ({ ...f, children_count: e.target.value }))}
              />
              <Select
                label="Primary Currency"
                value={form.primary_currency}
                error={errors.primaryCurrency}
                onChange={(e) => setForm((f) => ({ ...f, primary_currency: e.target.value }))}
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </Select>
              <Input
                label="Target Planned Budget"
                type="number"
                min="0"
                step="0.01"
                value={form.target_budget}
                error={errors.targetBudget}
                onChange={(e) => setForm((f) => ({ ...f, target_budget: e.target.value }))}
              />
              <Select
                label="Travel Style"
                value={form.travel_style}
                error={errors.travelStyle}
                onChange={(e) => setForm((f) => ({ ...f, travel_style: e.target.value }))}
              >
                <option value="budget">Budget</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
                <option value="luxury">Luxury</option>
              </Select>
              <Select
                label="Preferred Pace"
                value={form.pace}
                onChange={(e) => setForm((f) => ({ ...f, pace: e.target.value }))}
              >
                <option value="relaxed">Relaxed (2–3 stops/day)</option>
                <option value="balanced">Balanced (3–4 stops/day)</option>
                <option value="packed">Packed (5–6 stops/day)</option>
              </Select>
              <Input
                label="Preferred Transportation"
                placeholder="e.g. Metro, train, rental car"
                value={form.preferred_transport}
                onChange={(e) => setForm((f) => ({ ...f, preferred_transport: e.target.value }))}
              />
              <Input
                label="Accommodation Preference"
                placeholder="e.g. Boutique hotel near station"
                value={form.accommodation_preference}
                onChange={(e) => setForm((f) => ({ ...f, accommodation_preference: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Travel Interests
              </p>
              <div className="flex flex-wrap gap-2">
                {TRAVEL_INTERESTS.map((interest) => {
                  const selected = form.interests.includes(interest.value);
                  return (
                    <button
                      key={interest.value}
                      type="button"
                      onClick={() => toggleInterest(interest.value)}
                      className={
                        selected
                          ? 'rounded-full border border-brand-600 bg-brand-600 px-3 py-1 text-xs font-medium text-white'
                          : 'rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }
                    >
                      {interest.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="trip-notes"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Trip Notes
              </label>
              <textarea
                id="trip-notes"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Flight reminders, hotel preferences, or planning notes..."
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:ring-2 focus:ring-brand-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <Button as={Link} to="/modules/unified-trip-planner" variant="secondary">
                Cancel
              </Button>
              <Button type="submit" isLoading={isMutating}>
                <Save className="h-4 w-4" aria-hidden="true" />
                {existing ? 'Save Changes' : 'Create Trip'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
