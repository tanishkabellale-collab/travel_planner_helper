import { NavLink, Outlet } from 'react-router-dom';
import { CloudOff, Lock, PhoneCall, RefreshCw, Wifi } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Spinner } from '../../../components/ui/Spinner';
import { cn } from '../../../utils/cn';
import { HELP_DESK_NAV_ITEMS } from '../constants';
import { useHelpDesk } from '../context/HelpDeskContext';

export function HelpDeskShell() {
  const {
    canPersist,
    isOnline,
    isSupabaseConfigured,
    isLoading,
    diagnostics,
    actionError,
    actionSuccess,
    clearFeedback,
  } = useHelpDesk();

  const handleApplyUpdate = () => {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker?.controller) {
      window.location.reload();
      return;
    }
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      window.location.reload();
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-(--shadow-subtle) sm:px-4 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900">
        <nav aria-label="Help Desk sections" className="flex flex-wrap items-center gap-1">
          {HELP_DESK_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'inline-flex min-h-[38px] items-center rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm',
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
          <Badge variant={isOnline ? 'success' : 'warning'} className="gap-1">
            {isOnline ? (
              <Wifi className="h-3 w-3" aria-hidden="true" />
            ) : (
              <CloudOff className="h-3 w-3" aria-hidden="true" />
            )}
            {isOnline ? 'Online' : 'Offline Mode'}
          </Badge>

          {diagnostics.pendingQueueCount > 0 && (
            <Badge variant="warning">
              {diagnostics.pendingQueueCount} Pending Sync
            </Badge>
          )}

          <Badge variant={canPersist ? 'brand' : 'neutral'} className="gap-1">
            <Lock className="h-3 w-3" aria-hidden="true" />
            {canPersist ? 'Cloud Sync Ready' : isSupabaseConfigured ? 'Sign in for cloud' : 'Local Offline Ready'}
          </Badge>

          <a
            href="tel:112"
            aria-label="Call 112 National Emergency Response"
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold text-white shadow-xs transition-colors hover:bg-rose-700"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            112 SOS
          </a>
        </div>
      </div>

      {diagnostics.swState === 'update_available' && (
        <Alert variant="info" title="App update ready">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>A newer offline emergency bundle is available.</span>
            <button
              type="button"
              onClick={handleApplyUpdate}
              className="inline-flex items-center gap-1 rounded-md bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Reload Now
            </button>
          </div>
        </Alert>
      )}

      {!isOnline && (
        <Alert variant="warning" title="You are offline — Emergency numbers remain available">
          Verified official helplines (112, 181, 1930, 1363, 139) and your saved personal contacts are available offline. Non-emergency support cases will be queued locally until you reconnect.
        </Alert>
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
        <Alert variant="success" title="Status">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{actionSuccess}</span>
            <button type="button" onClick={clearFeedback} className="text-xs font-semibold underline">
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <Spinner size="lg" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Loading Help Now &amp; Emergency Support...
          </p>
        </div>
      ) : (
        <Outlet />
      )}
    </div>
  );
}
