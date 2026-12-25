import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
  validateRequired,
} from '../utils/validators';
import { config } from '../services/config';
import { apiRequest } from '../services/apiClient';

export function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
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

    const nameError = validateRequired(form.fullName, 'Full name');
    const emailError = validateEmail(form.email);
    const passwordError = validatePassword(form.password, { minLength: 8 });
    const confirmError = validateConfirmPassword(form.password, form.confirmPassword);

    if (nameError) nextErrors.fullName = nameError;
    if (emailError) nextErrors.email = emailError;
    if (passwordError) nextErrors.password = passwordError;
    if (confirmError) nextErrors.confirmPassword = confirmError;

    setErrors(nextErrors);
    setSubmitFeedback(null);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          password: form.password,
        }),
      });
      setSubmitFeedback({
        variant: 'info',
        title: 'Response received',
        message:
          'Registration endpoint responded. Onboarding flow will be finalized with the backend auth contract.',
      });
    } catch (error) {
      setSubmitFeedback({
        variant: 'error',
        title:
          error.name === 'ApiNotConfiguredError'
            ? 'Registration backend not connected'
            : 'Unable to create account',
        message:
          error.name === 'ApiNotConfiguredError'
            ? 'Form validation passed, but no backend API is configured yet (VITE_API_BASE_URL is empty). No account data was stored.'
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
          <CardTitle className="text-2xl">Create your account</CardTitle>
          <CardDescription>
            Prepare your traveler profile for upcoming trip tools and emergency contacts.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {!config.isApiConfigured && (
            <Alert variant="warning" title="Registration not connected yet">
              Account creation requires a configured backend API. You can test client-side validation below without storing any data.
            </Alert>
          )}

          {submitFeedback && (
            <Alert variant={submitFeedback.variant} title={submitFeedback.title}>
              {submitFeedback.message}
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Full name"
              type="text"
              name="fullName"
              autoComplete="name"
              placeholder="Alex Rivera"
              value={form.fullName}
              onChange={handleChange('fullName')}
              error={errors.fullName}
              required
            />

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
                autoComplete="new-password"
                placeholder="At least 8 characters"
                hint="Use at least 8 characters."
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

            <Input
              label="Confirm password"
              type={showPassword ? 'text' : 'password'}
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              error={errors.confirmPassword}
              required
            />

            <Button type="submit" isLoading={submitting} className="w-full">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Create account
            </Button>
          </form>

          <div className="border-t border-slate-100 pt-4 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-brand-700 hover:text-brand-900 dark:text-brand-400 dark:hover:text-brand-300"
            >
              Log in
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
