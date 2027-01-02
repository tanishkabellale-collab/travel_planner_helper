import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Button } from '../../../components/ui/Button';
import { useCostCalculator } from '../context/CostCalculatorContext';
import { SUPPORTED_CURRENCIES } from '../currencies';
import { TRAVEL_STYLE_OPTIONS } from '../constants';
import { validateTripConfig, validateCurrencySettings } from '../validators';

const fieldClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white';

const labelClass = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300';

function currencyCode(item) {
  if (typeof item === 'string') return item;
  return item.code || item.currency_code || item.value || '';
}

export function TripConfigurationPage() {
  const navigate = useNavigate();
  const { bundle, setBundle, saveTripAndSettings, isLoadingInitial } = useCostCalculator();
  const loading = isLoadingInitial;

  const [trip, setTrip] = useState(bundle.trip);
  const [settings, setSettings] = useState(bundle.budgetSettings);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && bundle.trip) {
      setTrip(bundle.trip);
      setSettings(bundle.budgetSettings);
    }
  }, [loading, bundle.trip, bundle.budgetSettings]);

  const updateTrip = (key, value) => {
    setTrip((current) => ({ ...current, [key]: value }));
  };

  const updateSettings = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const tripErrors = validateTripConfig(trip);
    const settingsErrors = validateCurrencySettings(settings);
    const combinedErrors = {};

    Object.entries(tripErrors).forEach(([key, value]) => {
      combinedErrors[key] = value;
    });

    Object.entries(settingsErrors).forEach(([key, value]) => {
      combinedErrors[key] = value;
    });

    setErrors(combinedErrors);

    if (Object.keys(combinedErrors).length > 0) return;

    const adults = Number(trip.adults_count);
    const children = Number(trip.children_count);

    const updatedTrip = {
      ...trip,
      adults_count: adults,
      children_count: children,
      travellers_total: adults + children,
      target_budget: Number(trip.target_budget),
    };

    const updatedSettings = {
      ...settings,
      conversion_fee_pct: Number(settings.conversion_fee_pct),
      currency_spread_pct: Number(settings.currency_spread_pct),
      contingency_pct: Number(settings.contingency_pct),
      exchange_rate:
        settings.exchange_rate === '' ? null : Number(settings.exchange_rate),
    };

    setSaving(true);

    try {
      setBundle((current) => ({
        ...current,
        trip: updatedTrip,
        budgetSettings: updatedSettings,
      }));

      await saveTripAndSettings({
        tripData: updatedTrip,
        settingsData: updatedSettings,
      });

      navigate('/modules/true-cost-calculator');
    } catch (error) {
      setErrors({ form: error.message || 'Unable to save trip configuration.' });
    } finally {
      setSaving(false);
    }
  };

  const currencyOptions = SUPPORTED_CURRENCIES.map(currencyCode).filter(Boolean);

  if (loading) {
    return <p className="p-6 text-sm text-slate-500">Loading trip configuration...</p>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trip Configuration"
        description="Set up your destination, travel dates, travellers and budget."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-semibold">Trip details</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Trip name" error={errors.tripName}>
              <input className={fieldClass} value={trip.trip_name || ''} onChange={(e) => updateTrip('trip_name', e.target.value)} placeholder="My vacation" />
            </Field>

            <Field label="Destination country" error={errors.destinationCountry}>
              <input className={fieldClass} value={trip.destination_country || ''} onChange={(e) => updateTrip('destination_country', e.target.value)} placeholder="Japan" />
            </Field>

            <Field label="Destination city">
              <input className={fieldClass} value={trip.destination_city || ''} onChange={(e) => updateTrip('destination_city', e.target.value)} placeholder="Tokyo" />
            </Field>

            <Field label="Origin city">
              <input className={fieldClass} value={trip.origin_city || ''} onChange={(e) => updateTrip('origin_city', e.target.value)} placeholder="Pune" />
            </Field>

            <Field label="Departure date" error={errors.departureDate}>
              <input type="date" className={fieldClass} value={trip.departure_date || ''} onChange={(e) => updateTrip('departure_date', e.target.value)} />
            </Field>

            <Field label="Return date" error={errors.returnDate}>
              <input type="date" className={fieldClass} value={trip.return_date || ''} onChange={(e) => updateTrip('return_date', e.target.value)} />
            </Field>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-semibold">Travellers and budget</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Adults" error={errors.adultsCount}>
              <input type="number" min="1" max="100" className={fieldClass} value={trip.adults_count ?? 1} onChange={(e) => updateTrip('adults_count', e.target.value)} />
            </Field>

            <Field label="Children" error={errors.childrenCount}>
              <input type="number" min="0" max="100" className={fieldClass} value={trip.children_count ?? 0} onChange={(e) => updateTrip('children_count', e.target.value)} />
            </Field>

            <Field label="Primary currency" error={errors.primaryCurrency}>
              <select className={fieldClass} value={trip.primary_currency || 'INR'} onChange={(e) => updateTrip('primary_currency', e.target.value)}>
                {currencyOptions.map((code) => <option key={code} value={code}>{code}</option>)}
              </select>
            </Field>

            <Field label="Target budget" error={errors.targetBudget}>
              <input type="number" min="0" step="0.01" className={fieldClass} value={trip.target_budget ?? 0} onChange={(e) => updateTrip('target_budget', e.target.value)} />
            </Field>

            <Field label="Travel style" error={errors.travelStyle}>
              <select className={fieldClass} value={trip.travel_style || 'standard'} onChange={(e) => updateTrip('travel_style', e.target.value)}>
                {TRAVEL_STYLE_OPTIONS.map((style) => (
                  <option key={style.value} value={style.value}>{style.label || style.value}</option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-semibold">Currency and cost settings</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Base currency" error={errors.baseCurrency}>
              <select className={fieldClass} value={settings.base_currency || 'INR'} onChange={(e) => updateSettings('base_currency', e.target.value)}>
                {currencyOptions.map((code) => <option key={code} value={code}>{code}</option>)}
              </select>
            </Field>

            <Field label="Target currency" error={errors.targetCurrency}>
              <select className={fieldClass} value={settings.target_currency || trip.primary_currency || 'INR'} onChange={(e) => updateSettings('target_currency', e.target.value)}>
                {currencyOptions.map((code) => <option key={code} value={code}>{code}</option>)}
              </select>
            </Field>

            <Field label="Manual exchange rate (optional)" error={errors.exchangeRate}>
              <input type="number" min="0" step="any" className={fieldClass} value={settings.exchange_rate ?? ''} onChange={(e) => updateSettings('exchange_rate', e.target.value)} placeholder="Leave empty if unavailable" />
            </Field>

            <Field label="Conversion fee (%)" error={errors.conversionFeePct}>
              <input type="number" min="0" max="100" step="0.1" className={fieldClass} value={settings.conversion_fee_pct ?? 0} onChange={(e) => updateSettings('conversion_fee_pct', e.target.value)} />
            </Field>

            <Field label="Currency spread (%)" error={errors.currencySpreadPct}>
              <input type="number" min="0" max="100" step="0.1" className={fieldClass} value={settings.currency_spread_pct ?? 0} onChange={(e) => updateSettings('currency_spread_pct', e.target.value)} />
            </Field>

            <Field label="Contingency allowance (%)" error={errors.contingencyPct}>
              <input type="number" min="0" max="100" step="0.1" className={fieldClass} value={settings.contingency_pct ?? 0} onChange={(e) => updateSettings('contingency_pct', e.target.value)} />
            </Field>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            No live exchange rate is assumed. Leave the manual rate empty if you do not have a verified rate.
          </p>
        </section>

        <Field label="Additional notes">
          <textarea rows="3" className={fieldClass} value={trip.notes || ''} onChange={(e) => updateTrip('notes', e.target.value)} placeholder="Optional trip notes..." />
        </Field>

        {errors.form && <p role="alert" className="text-sm text-red-600">{errors.form}</p>}

        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => navigate('/modules/true-cost-calculator')}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save configuration'}
          </Button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
