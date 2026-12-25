import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Layers,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent } from '../components/ui/Card';
import { TRAVEL_MODULES } from '../features/registry';

const PRINCIPLES = [
  {
    icon: Layers,
    title: 'Modular by design',
    description:
      'Each capability is isolated in its own module boundary so budgeting, safety alerts, and planning evolve independently.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent & honest',
    description:
      'No hidden fees, inflated estimates, or simulated status indicators. Unavailable services are clearly labeled.',
  },
  {
    icon: Lock,
    title: 'Privacy-conscious foundation',
    description:
      'Environment-based configuration with zero hardcoded secrets and explicit backend API boundaries.',
  },
];

export function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-brand-50/80 via-slate-50/40 to-transparent dark:from-brand-950/50 dark:via-slate-900/20 dark:to-transparent"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="brand" className="mb-5">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Platform Foundation Preview
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-slate-100">
              Travel smarter with clarity at every step
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Traveler Helper Platform brings five essential travel tools into one calm, dependable workspace — built to keep costs transparent, pricing fair, and support within reach.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button as={Link} to="/dashboard" size="lg">
                Open dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button as={Link} to="/register" variant="secondary" size="lg">
                Create account
              </Button>
            </div>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Early foundation build — explore the workspace shell and module roadmap. Backend services are not connected yet.
            </p>
          </div>
        </div>
      </section>

      {/* Five Modules Overview */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-700 dark:text-brand-400">
            Five connected modules
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            Everything planned for your trip workspace
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            The foundation is wired with clean routes and shared components. Each module below will be built independently on top of this architecture.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TRAVEL_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Card
                key={mod.slug}
                className="flex flex-col transition-shadow duration-150 hover:shadow-(--shadow-elevated)"
              >
                <CardContent className="flex flex-1 flex-col pt-6">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border ${mod.accentClass}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <Badge
                      variant={
                        mod.status === 'active'
                          ? 'success'
                          : mod.status === 'ui-ready'
                            ? 'brand'
                            : 'warning'
                      }
                    >
                      {mod.statusLabel}
                    </Badge>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {mod.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {mod.description}
                  </p>
                  <Link
                    to={mod.path}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 transition-colors hover:text-brand-900 dark:text-brand-400 dark:hover:text-brand-300"
                  >
                    {mod.status === 'active' || mod.status === 'ui-ready'
                      ? 'Open module'
                      : 'View module shell'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Platform Principles */}
      <section className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            {PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
