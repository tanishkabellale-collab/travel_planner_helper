import { Link } from 'react-router-dom';
import { Compass, Home, LayoutDashboard } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-400">
        404 — Page not found
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
        We couldn&apos;t find that route
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
        The link you followed may be outdated or the page does not exist in this foundation build.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button as={Link} to="/dashboard">
          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          Go to dashboard
        </Button>
        <Button as={Link} to="/" variant="secondary">
          <Home className="h-4 w-4" aria-hidden="true" />
          Back to home
        </Button>
      </div>
    </div>
  );
}
