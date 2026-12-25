import { useState } from 'react';
import { Save, ShieldAlert, User } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { validateProfileFields } from '../utils/validators';
import { config } from '../services/config';
import { apiRequest } from '../services/apiClient';

const CURRENCIES = [
  { code: 'USD', label: 'USD — US Dollar' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'GBP', label: 'GBP — British Pound' },
  { code: 'INR', label: 'INR — Indian Rupee' },
  { code: 'JPY', label: 'JPY — Japanese Yen' },
  { code: 'AUD', label: 'AUD — Australian Dollar' },
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ja', label: 'Japanese' },
];

export function ProfilePage() {
  const [form, setForm] = useState({
    fullName: '',
    homeCity: '',
    homeCurrency: 'USD',
    preferredLanguage: 'en',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  function handleChange(field) {
    return (event) => {
      const value = event.target.value;
      setForm((prev) => ({ ...prev, [field]: value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: '' }));
      }
      if (feedback) setFeedback(null);
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateProfileFields(form);
    setErrors(nextErrors);
    setFeedback(null);

    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          homeCity: form.homeCity.trim(),
          homeCurrency: form.homeCurrency,
          preferredLanguage: form.preferredLanguage,
        }),
      });
      setFeedback({
        variant: 'info',
        title: 'Response received',
        message: 'Profile API responded. Persistence confirmation will be wired with the backend contract.',
      });
    } catch (error) {
      setFeedback({
        variant: 'error',
        title:
          error.name === 'ApiNotConfiguredError'
            ? 'Profile changes cannot be saved yet'
            : 'Unable to update profile',
        message:
          error.name === 'ApiNotConfiguredError'
            ? 'Validation passed, but no backend API is configured (VITE_API_BASE_URL is empty). Your inputs remain in this browser tab only and are not persisted.'
            : error.message,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="neutral">Account</Badge>}
        title="Traveler Profile"
        description="Configure your personal defaults so future modules can calculate accurate costs and local guidance."
      />

      {!config.isApiConfigured && (
        <Alert variant="warning" title="Profile persistence not connected">
          No user session or profile API is connected yet. Changes entered below are validated client-side but will not be saved to a server.
        </Alert>
      )}

      {feedback && (
        <Alert variant={feedback.variant} title={feedback.title}>
          {feedback.message}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal details & travel defaults</CardTitle>
            <CardDescription>
              These defaults will inform currency conversions, phrasebook language, and itinerary formatting.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit} noValidate>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full name"
                  type="text"
                  name="fullName"
                  placeholder="Enter your name"
                  value={form.fullName}
                  onChange={handleChange('fullName')}
                  error={errors.fullName}
                  required
                />
                <Input
                  label="Email address"
                  type="email"
                  name="email"
                  value=""
                  placeholder="Populated after sign-in"
                  hint="Linked once authentication is connected."
                  disabled
                />
              </div>

              <Input
                label="Home city / country"
                type="text"
                name="homeCity"
                placeholder="e.g., Bengaluru, India"
                value={form.homeCity}
                onChange={handleChange('homeCity')}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Home currency"
                  name="homeCurrency"
                  value={form.homeCurrency}
                  onChange={handleChange('homeCurrency')}
                  error={errors.homeCurrency}
                  required
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency.code} value={currency.code}>
                      {currency.label}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Preferred language"
                  name="preferredLanguage"
                  value={form.preferredLanguage}
                  onChange={handleChange('preferredLanguage')}
                  error={errors.preferredLanguage}
                  required
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </Select>
              </div>
            </CardContent>

            <CardFooter>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Required fields are marked with{' '}
                <span className="text-rose-600 dark:text-rose-400">*</span>
              </span>
              <Button type="submit" isLoading={saving}>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save profile
              </Button>
            </CardFooter>
          </form>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <User className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {form.fullName.trim() || 'Guest traveler'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Not signed in</p>
                <Badge variant="warning" className="mt-2">
                  No active session
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <div>
                <CardTitle className="text-base">Emergency contacts</CardTitle>
                <CardDescription>
                  Dedicated emergency contact management will be introduced with the Travel Help Desk & Emergency Assistance module.
                </CardDescription>
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>
    </div>
  );
}
