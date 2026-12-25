import { useState } from 'react';
import { Monitor, Moon, Save, Sun } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/Card';
import { Select } from '../components/ui/Select';
import { Switch } from '../components/ui/Switch';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { useTheme } from '../contexts/ThemeContext';
import { config } from '../services/config';
import { apiRequest } from '../services/apiClient';
import { cn } from '../utils/cn';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export function SettingsPage() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [preferences, setPreferences] = useState({
    scamAlerts: true,
    priceChangeNotices: false,
    itineraryReminders: true,
    measurementUnit: 'metric',
    currencyDisplay: 'symbol',
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  function updatePreference(key, value) {
    setPreferences((prev) => ({ ...prev, [key]: value }));
    if (feedback) setFeedback(null);
  }

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    try {
      await apiRequest('/settings', {
        method: 'PUT',
        body: JSON.stringify(preferences),
      });
      setFeedback({
        variant: 'info',
        title: 'Response received',
        message: 'Settings endpoint responded. Sync confirmation will be finalized with the backend contract.',
      });
    } catch (error) {
      setFeedback({
        variant: 'error',
        title:
          error.name === 'ApiNotConfiguredError'
            ? 'Settings cannot be persisted yet'
            : 'Unable to save settings',
        message:
          error.name === 'ApiNotConfiguredError'
            ? 'No backend API is configured (VITE_API_BASE_URL is empty). Toggle changes are kept temporarily in memory for this session only. Your Light/Dark theme preference is persisted locally in your browser.'
            : error.message,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="neutral">Preferences</Badge>}
        title="Settings"
        description="Manage appearance, notification preferences, display units, and inspect the current client environment configuration."
      />

      {feedback && (
        <Alert variant={feedback.variant} title={feedback.title}>
          {feedback.message}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Appearance / Persistent Theme Picker */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Choose how Traveler Helper Platform looks. Saved automatically in your browser.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div
                role="radiogroup"
                aria-label="Theme preference"
                className="grid grid-cols-3 gap-3"
              >
                {THEME_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const isSelected = theme === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setTheme(option.value)}
                      className={cn(
                        'flex flex-col items-center gap-2 rounded-xl border px-3 py-4 text-sm font-medium transition-colors cursor-pointer',
                        isSelected
                          ? 'border-brand-600 bg-brand-50 text-brand-800 dark:border-brand-400 dark:bg-brand-950/70 dark:text-brand-200'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active theme:{' '}
                <span className="font-medium capitalize text-slate-700 dark:text-slate-200">
                  {resolvedTheme}
                </span>
                {theme === 'system' ? ' (following system preference)' : ''}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Alert & notification preferences</CardTitle>
              <CardDescription>
                Intended defaults for future modules. Delivery channels (email/push) are not connected in this foundation build.
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
              <Switch
                label="Tourist scam advisories"
                description="Prioritize destination safety and overcharging alerts when available."
                checked={preferences.scamAlerts}
                onChange={(val) => updatePreference('scamAlerts', val)}
              />
              <Switch
                label="Price benchmark updates"
                description="Receive notices when typical local prices shift significantly."
                checked={preferences.priceChangeNotices}
                onChange={(val) => updatePreference('priceChangeNotices', val)}
              />
              <Switch
                label="Itinerary reminders"
                description="Highlight upcoming bookings and transit steps in Unified Trip Planner."
                checked={preferences.itineraryReminders}
                onChange={(val) => updatePreference('itineraryReminders', val)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Regional & display format</CardTitle>
              <CardDescription>
                Choose how distances and monetary amounts should appear across modules.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Measurement units"
                value={preferences.measurementUnit}
                onChange={(e) => updatePreference('measurementUnit', e.target.value)}
              >
                <option value="metric">Metric (km, °C)</option>
                <option value="imperial">Imperial (mi, °F)</option>
              </Select>
              <Select
                label="Currency format"
                value={preferences.currencyDisplay}
                onChange={(e) => updatePreference('currencyDisplay', e.target.value)}
              >
                <option value="symbol">Symbol ($100, €100)</option>
                <option value="code">ISO code (USD 100, EUR 100)</option>
              </Select>
            </CardContent>
            <CardFooter>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Requires backend API to persist across devices.
              </span>
              <Button onClick={handleSave} isLoading={saving}>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save preferences
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Read-only Environment Summary */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Environment overview</CardTitle>
            <CardDescription>
              Public runtime configuration loaded from{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-xs dark:bg-slate-800 dark:text-slate-200">
                VITE_*
              </code>{' '}
              variables.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Environment</span>
              <Badge variant="neutral">{config.appEnv}</Badge>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Backend API</span>
              <Badge variant={config.isApiConfigured ? 'success' : 'warning'}>
                {config.isApiConfigured ? 'Configured' : 'Unset'}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Supabase</span>
              <Badge variant={config.isSupabaseConfigured ? 'success' : 'warning'}>
                {config.isSupabaseConfigured ? 'Configured' : 'Unset'}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Support email</span>
              <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                {config.supportEmail || 'Not set'}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
