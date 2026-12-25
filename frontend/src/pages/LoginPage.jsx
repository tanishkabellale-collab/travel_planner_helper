import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { validateEmail, validatePassword } from '../utils/validators';
import { config } from '../services/config';
import { apiRequest } from '../services/apiClient';

export function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState(null);

  function handleChange(field) {
    return (event) => {
      const value = event.target.value;
      setForm((prev) => ({ ...prev, [field]: value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: '' }));
      }
      if (submitFeedback) {
        setSubmitFeedback(null);
      }
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    const emailError = validateEmail(form.email);
    const passwordError = validatePassword(form.password, { minLength: 1 });

    if (emailError) nextErrors.email = emailError;
    if (passwordError) nextErrors.password = passwordError;

    setErrors(nextErrors);
    setSubmitFeedback(null);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
        }),
      });
      setSubmitFeedback({
        variant: 'info',
        title: 'Response received',
        message:
          'Authentication endpoint responded. Session storage handling will be wired alongside the backend API specification.',
      });
    } catch (error) {
      setSubmitFeedback({
        variant: 'error',
        title:
          error.name === 'ApiNotConfiguredError'
            ? 'Authentication backend not connected'
            : 'Unable to sign in',
        message:
          error.name === 'ApiNotConfiguredError'
            ? 'Form validation passed, but no authentication API is configured (VITE_API_BASE_URL is empty). You can still explore the dashboard shell directly.'
            : error.message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Log in</CardTitle>
          <CardDescription>
            Sign in to access your saved trips, alerts, and preferences.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {!config.isApiConfigured && (
            <Alert variant="warning" title="Authentication not connected yet">
              Client-side validation is active, but no backend API URL is configured in this foundation build.
            </Alert>
          )}

          {submitFeedback && (
            <Alert variant={submitFeedback.variant} title={submitFeedback.title}>
              {submitFeedback.message}
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange('email')}
              error={errors.email}
              required
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange('password')}
                error={errors.password}
                className="pr-11"
                required
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-2.5 top-[34px] inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <Button type="submit" isLoading={submitting} className="w-full">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Log in
            </Button>
          </form>

          <div className="border-t border-slate-100 pt-4 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-medium text-brand-700 hover:text-brand-900 dark:text-brand-400 dark:hover:text-brand-300"
            >
              Create one
            </Link>
          </div>

          <div className="text-center">
            <Link
              to="/dashboard"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Continue to foundation dashboard preview →
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
