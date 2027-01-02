import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CloudOff,
  FileText,
  Languages,
  PhoneCall,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  TrainFront,
  UserCheck,
  Wifi,
} from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LocationSafetyCard } from '../components/LocationSafetyCard';
import { INCIDENT_CATEGORY_MAP, INCIDENT_STATUS_META } from '../constants';
import { useHelpDesk } from '../context/HelpDeskContext';
import { buildTelHref } from '../utils/emergencyDirectory';

const SHORTCUT_CARDS = [
  {
    number: '112',
    title: 'Police, Ambulance & Fire',
    subtitle: 'Pan-India ERSS Unified Emergency',
    scope: 'National',
    accent: 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30',
    btn: 'bg-rose-600 hover:bg-rose-700',
    icon: ShieldAlert,
  },
  {
    number: '181',
    title: 'Women Helpline',
    subtitle: '24x7 toll-free (excl. West Bengal)',
    scope: 'State-dependent',
    accent: 'border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/25',
    btn: 'bg-amber-700 hover:bg-amber-800',
    icon: UserCheck,
  },
  {
    number: '1930',
    title: 'Cybercrime & Fraud',
    subtitle: 'Report UPI / card / bank fraud fast',
    scope: 'National',
    accent: 'border-sky-200 bg-sky-50/60 dark:border-sky-900/60 dark:bg-sky-950/25',
    btn: 'bg-sky-700 hover:bg-sky-800',
    icon: Shield,
  },
  {
    number: '1363',
    title: 'Tourist Helpline',
    subtitle: '24x7 · 12 languages · alt 1800-11-1363',
    scope: 'National',
    accent: 'border-teal-200 bg-teal-50/60 dark:border-teal-900/60 dark:bg-teal-950/25',
    btn: 'bg-brand-700 hover:bg-brand-800',
    icon: PhoneCall,
  },
  {
    number: '139',
    title: 'Indian Railways',
    subtitle: 'Press 1 for Security & Medical',
    scope: 'National',
    accent: 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900',
    btn: 'bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600',
    icon: TrainFront,
  },
];

export function HelpDeskDashboardPage() {
  const {
    incidents,
    queuedCases,
    documents,
    primaryPersonalContact,
    diagnostics,
    canPersist,
    isOnline,
    isSyncingQueue,
    syncPendingCases,
  } = useHelpDesk();

  const pendingCases = queuedCases.filter((c) => c.sync_status !== 'synced');
  const openCount = incidents.filter((i) => !['resolved', 'closed'].includes(i.status)).length;

  return (
    <div className="space-y-6">
      {/* High-Contrast Instant SOS Hero (Zero Forms Required) */}
      <section
        aria-label="Emergency SOS action"
        className="rounded-2xl border border-rose-200 bg-white p-5 shadow-(--shadow-subtle) sm:p-6 dark:border-rose-900/70 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="danger">Help Now / Emergency SOS</Badge>
              <Badge variant={isOnline ? 'success' : 'warning'} className="gap-1">
                {isOnline ? <Wifi className="h-3 w-3" aria-hidden="true" /> : <CloudOff className="h-3 w-3" aria-hidden="true" />}
                {isOnline ? 'Online' : 'Offline Ready'}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Immediate Emergency Assistance
            </h1>
            <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Verified official Indian helplines available instantly — no forms or login required. Safar Go <strong>does not</strong> dispatch emergency services or claim calls have connected.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:shrink-0">
            <a
              href="tel:112"
              className="inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl bg-rose-600 px-6 py-3.5 text-lg font-extrabold text-white shadow-sm transition-colors hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
            >
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
              SOS — Call 112
            </a>
            <Button
              as={Link}
              to="/modules/travel-help-desk/report"
              variant="secondary"
              className="min-h-[56px]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Log Support Case
            </Button>
          </div>
        </div>
      </section>

      {/* 1-Tap Verified Emergency Shortcuts */}
      <section aria-label="Verified emergency helpline shortcuts" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {SHORTCUT_CARDS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.number}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${item.accent}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Icon className="h-5 w-5 text-slate-800 dark:text-slate-100" aria-hidden="true" />
                  <Badge variant={item.scope === 'National' ? 'brand' : 'warning'}>
                    {item.scope}
                  </Badge>
                </div>
                <p className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {item.subtitle}
                </p>
              </div>
              <a
                href={buildTelHref(item.number) || `tel:${item.number}`}
                className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-white transition-colors ${item.btn}`}
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                Call {item.number}
              </a>
            </div>
          );
        })}
      </section>

      {/* Primary Personal Contact + Optional Location Assistance */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCheck className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Primary Personal Contact
            </CardTitle>
            <CardDescription>
              Quick-call a trusted family member or friend (saved offline).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {primaryPersonalContact ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {primaryPersonalContact.name}
                  </p>
                  <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                    {primaryPersonalContact.phone_number}
                    {primaryPersonalContact.relationship ? ` · ${primaryPersonalContact.relationship}` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={buildTelHref(primaryPersonalContact.phone_number) || '#'}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                  >
                    <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    Call
                  </a>
                  <Button
                    as={Link}
                    to="/modules/travel-help-desk/emergency-contacts"
                    variant="secondary"
                    size="sm"
                    className="min-h-[40px]"
                  >
                    Manage
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No personal emergency contact saved yet.
                </p>
                <Button as={Link} to="/modules/travel-help-desk/emergency-contacts" size="sm">
                  Add Contact
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <LocationSafetyCard />
      </div>

      {/* Offline Pending Queue Alert (if any) */}
      {pendingCases.length > 0 && (
        <Alert variant="warning" title={`${pendingCases.length} support case(s) pending synchronization`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Stored safely on this device. They have <strong>not</strong> been submitted to the server yet.
            </span>
            {canPersist && (
              <Button
                size="sm"
                variant="secondary"
                isLoading={isSyncingQueue}
                onClick={() => syncPendingCases({ forceRetry: true })}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry Sync
              </Button>
            )}
          </div>
        </Alert>
      )}

      {/* Secondary Quick Links */}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            to: '/modules/travel-help-desk/emergency-contacts',
            icon: PhoneCall,
            title: 'Verified Directory & Personal Contacts',
            desc: 'Official sources, state caveats (181), cybercrime (1930) & personal contact manager.',
          },
          {
            to: '/modules/travel-help-desk/documents',
            icon: FileText,
            title: 'Personal Document Vault',
            desc: `${documents.length} private document(s) in encrypted Supabase Storage.`,
          },
          {
            to: '/modules/smart-phrasebook/emergency',
            icon: Languages,
            title: 'Emergency Phrases (Feature 9)',
            desc: 'Show-to-local medical, police & lost-passport phrases.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-(--shadow-subtle) transition-colors hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900"
            >
              <Icon className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
                {item.title}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{item.desc}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 dark:text-brand-400">
                Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>

      {/* Support Cases + Operational Diagnostics */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Support Cases ({incidents.length} synced · {openCount} open)</CardTitle>
            <CardDescription>
              Private logs visible only to your authenticated account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {incidents.length === 0 ? (
              <EmptyState
                icon={ShieldAlert}
                title="No incidents logged"
                description="Use the incident reporting workflow to keep a structured record and view rule-based next steps."
                className="py-8"
                action={
                  <Button as={Link} to="/modules/travel-help-desk/report" size="sm">
                    Report an Incident
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {incidents.slice(0, 6).map((inc) => {
                  const statusMeta = INCIDENT_STATUS_META[inc.status] || INCIDENT_STATUS_META.submitted;
                  return (
                    <Link
                      key={inc.id}
                      to={`/modules/travel-help-desk/incidents/${inc.id}`}
                      className="flex items-center justify-between gap-3 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                          <Badge variant="neutral">{INCIDENT_CATEGORY_MAP[inc.category] || inc.category}</Badge>
                        </div>
                        <p className="mt-1 truncate font-semibold text-slate-900 dark:text-slate-100">
                          {inc.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {inc.city ? `${inc.city}, ` : ''}{inc.country} · {inc.incident_date}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              System &amp; Offline Diagnostics
            </CardTitle>
            <CardDescription>
              No personal data is logged in operational status.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {[
              ['Connectivity', isOnline ? 'Online' : 'Offline'],
              ['Service Worker', diagnostics.swState],
              ['Offline Shell Cache', diagnostics.cacheReady ? `Ready (${diagnostics.cacheName})` : 'Not cached yet (installs in production build)'],
              ['Last API Status', diagnostics.lastApiStatus],
              ['Pending Queue', `${diagnostics.pendingQueueCount} pending · ${diagnostics.failedQueueCount} failed`],
              ['Last Sync', diagnostics.lastSyncAt ? new Date(diagnostics.lastSyncAt).toLocaleTimeString() : 'Never'],
            ].map(([label, val]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <span className="font-medium text-slate-500 dark:text-slate-400">{label}</span>
                <span className="text-right font-semibold text-slate-900 dark:text-slate-100">
                  {val}
                </span>
              </div>
            ))}
            {diagnostics.swError && (
              <p className="text-xs font-medium text-rose-600">{diagnostics.swError}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
