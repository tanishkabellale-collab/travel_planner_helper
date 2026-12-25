import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Settings, User } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { Card, CardContent } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { TRAVEL_MODULES } from '../features/registry';
import { config } from '../services/config';

export function DashboardPage() {
  const activeCount = TRAVEL_MODULES.filter((mod) => mod.status === 'active').length;

  return (
    <div className="space-y-8">
      <PageHeader
        badge={<Badge variant="brand">Workspace</Badge>}
        title="Traveler Dashboard"
        description="Central hub for all five modules of Traveler Helper Platform, plus your profile and preferences."
        actions={
          <>
            <Button as={Link} to="/profile" variant="secondary" size="sm">
              <User className="h-4 w-4" aria-hidden="true" />
              Profile
            </Button>
            <Button as={Link} to="/settings" variant="secondary" size="sm">
              <Settings className="h-4 w-4" aria-hidden="true" />
              Settings
            </Button>
          </>
        }
      />

      {!config.isApiConfigured && (
        <Alert variant="info" title="Foundation mode active">
          You are viewing the platform shell before module implementation and backend integration. Navigation, validation, error boundaries, and responsive layouts are active; module data and authentication require a backend API.
        </Alert>
      )}

      {/* Status Summary Row */}
      <section aria-label="Platform status summary" className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Planned Modules
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {TRAVEL_MODULES.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Registered in modular shell
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Active Modules
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{activeCount}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Scheduled for next build phases
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Backend API
            </p>
            <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {config.isApiConfigured ? 'Configured' : 'Not connected'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Controlled via{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] dark:bg-slate-800 dark:text-slate-200">
                VITE_API_BASE_URL
              </code>
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Five Module Cards */}
      <section aria-labelledby="modules-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="modules-heading"
              className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100"
            >
              Platform Modules
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              Select a module to open its reserved route shell and planned scope.
            </p>
          </div>
          <Badge variant="neutral">{TRAVEL_MODULES.length} total</Badge>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {TRAVEL_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Card
                key={mod.slug}
                className="group flex flex-col transition-all duration-150 hover:border-brand-300 hover:shadow-(--shadow-elevated) dark:hover:border-brand-600"
              >
                <CardContent className="flex flex-1 flex-col pt-6">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${mod.accentClass}`}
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

                  <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {mod.category}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {mod.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {mod.description}
                  </p>

                  <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <Link
                      to={mod.path}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 transition-colors hover:text-brand-900 dark:text-brand-400 dark:hover:text-brand-300"
                    >
                      {mod.status === 'active' || mod.status === 'ui-ready'
                        ? 'Open module'
                        : 'View module shell'}
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Recent Activity Empty State */}
      <section aria-labelledby="activity-heading" className="space-y-4">
        <h2
          id="activity-heading"
          className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100"
        >
          Recent Trips & Activity
        </h2>
        <EmptyState
          icon={Compass}
          title="No trips or saved items yet"
          description="Once the Unified Trip Planner and backend storage are connected, upcoming itineraries, cost estimates, and price alerts will appear here."
          action={
            <Button as={Link} to="/settings" variant="secondary">
              Review preferences
            </Button>
          }
        />
      </section>
    </div>
  );
}
