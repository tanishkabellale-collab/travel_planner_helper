import { Link, NavLink, Outlet } from 'react-router-dom';
import { CalendarRange, CheckCircle2, CloudOff, RefreshCw, WifiOff } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Spinner } from '../../../components/ui/Spinner';
import { cn } from '../../../utils/cn';
import { TRIP_PLANNER_NAV_ITEMS } from '../constants';
import { useTripPlanner } from '../context/TripPlannerContext';

export function TripPlannerShell() {
  const {
    canPersist,
    isOnline,
    isSupabaseConfigured,
    isAuthenticated,
    isLoading,
    isSyncing,
    pendingDraftCount,
    conflicts,
    actionError,
    actionSuccess,
    clearFeedback,
    syncLocalDrafts,
    resolveConflict,
  } = useTripPlanner();

  return (
    <div className="space-y-5 pb-[env(safe-area-inset-bottom)]">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-(--shadow-subtle) sm:px-4 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900">
        <nav
          aria-label="Unified Trip Planner navigation"
          className="flex flex-wrap items-center gap-1"
        >
          {TRIP_PLANNER_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm',
                  isActive
                    ? 'bg-brand-50 text-brand-800 dark:bg-brand-950/70 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          {canPersist && pendingDraftCount > 0 && (
            <Button
              size="sm"
              variant="secondary"
              isLoading={isSyncing}
              onClick={() => syncLocalDrafts()}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Sync {pendingDraftCount} draft{pendingDraftCount > 1 ? 's' : ''}
            </Button>
          )}
          <CalendarRange className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
          <Badge variant={canPersist ? 'success' : 'warning'}>
            {!isOnline ? (
              <>
                <WifiOff className="h-3 w-3" aria-hidden="true" />
                Offline Draft Mode
              </>
            ) : canPersist ? (
              <>
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Supabase Synced
              </>
            ) : (
              <>
                <CloudOff className="h-3 w-3" aria-hidden="true" />
                Local Draft Mode
              </>
            )}
          </Badge>
        </div>
      </div>

      {!isSupabaseConfigured && (
        <Alert variant="warning" title="Supabase not configured">
          Trips and itineraries are saved in your browser&apos;s local draft storage so they survive refreshes. They are <strong>not</strong> cloud-saved until Supabase is configured.
        </Alert>
      )}

      {isSupabaseConfigured && !isAuthenticated && (
        <Alert variant="info" title="Sign in to sync trips">
          Your local drafts persist in this browser.{' '}
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to sync trips and itineraries securely to Supabase.
        </Alert>
      )}

      {isOnline && conflicts.length > 0 && (
        <div className="space-y-2" aria-label="Sync conflicts">
          {conflicts.map((conflict) => (
            <Alert
              key={conflict.tripId}
              variant="warning"
              title={`Sync conflict detected: "${conflict.tripName}"`}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs sm:text-sm">
                  Both your local draft and the server version changed. Choose which version to keep — no data will be overwritten silently.
                </span>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => resolveConflict(conflict.tripId, 'keep_server')}
                  >
                    Keep Server
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => resolveConflict(conflict.tripId, 'keep_local')}
                  >
                    Keep Local
                  </Button>
                </div>
              </div>
            </Alert>
          ))}
        </div>
      )}

      {actionError && (
        <Alert variant="error" title="Action failed">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{actionError}</span>
            <button type="button" onClick={clearFeedback} className="text-xs font-semibold underline">
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {actionSuccess && (
        <Alert variant="success" title="Updated">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{actionSuccess}</span>
            <button type="button" onClick={clearFeedback} className="text-xs font-semibold underline">
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <Spinner size="lg" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Loading Unified Trip Planner...
          </p>
        </div>
      ) : (
        <Outlet />
      )}
    </div>
  );
}
