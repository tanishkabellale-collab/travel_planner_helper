import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FileText,
  Languages,
  PhoneCall,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { INCIDENT_CATEGORY_MAP, INCIDENT_STATUS_META } from '../constants';
import { useHelpDesk } from '../context/HelpDeskContext';

export function HelpDeskDashboardPage() {
  const { incidents, documents, trips, contacts } = useHelpDesk();

  const openCount = incidents.filter((i) => !['resolved', 'closed'].includes(i.status)).length;
  const resolvedCount = incidents.filter((i) => ['resolved', 'closed'].includes(i.status)).length;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="danger">Support &amp; Safety</Badge>}
        title="Travel Help Desk & Emergency Assistance"
        description="Access verified official emergency portals, log travel incidents with rule-based next steps, and manage private travel documents."
        actions={
          <Button as={Link} to="/modules/travel-help-desk/report">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Report Incident
          </Button>
        }
      />

      {/* Metrics */}
      <section aria-label="Help Desk metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Total Incidents', incidents.length, 'Private account records'],
          ['Open Incidents', openCount, 'Submitted or active'],
          ['Resolved / Closed', resolvedCount, 'Completed records'],
          ['Stored Documents', documents.length, 'Private encrypted vault'],
        ].map(([label, val, hint]) => (
          <Card key={label}>
            <CardContent className="pt-5 pb-5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {label}
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{val}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            to: '/modules/travel-help-desk/emergency-contacts',
            icon: PhoneCall,
            title: 'Emergency Contacts',
            desc: contacts.length > 0 ? `${contacts.length} published contact(s) available.` : 'Official government & consular portals.',
          },
          {
            to: '/modules/travel-help-desk/documents',
            icon: FileText,
            title: 'Personal Document Vault',
            desc: 'Private passport, visa, ticket & insurance storage.',
          },
          {
            to: '/modules/smart-phrasebook/emergency',
            icon: Languages,
            title: 'Emergency Phrases (Feature 9)',
            desc: 'Quick medical, police & lost-passport phrases.',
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

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        {/* Recent Incidents */}
        <Card>
          <CardHeader>
            <CardTitle>My Support &amp; Incident Logs</CardTitle>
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
                className="py-10"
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

        {/* Trip Context */}
        <Card>
          <CardHeader>
            <CardTitle>Connected Trips (Feature 10)</CardTitle>
            <CardDescription>
              Attach incidents or travel documents to your trips.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {trips.length === 0 ? (
              <EmptyState
                title="No trips linked yet"
                description="Create a trip in the Unified Trip Planner to associate incidents and documents."
                className="py-8"
                action={
                  <Button as={Link} to="/modules/unified-trip-planner" variant="secondary" size="sm">
                    Open Trip Planner
                  </Button>
                }
              />
            ) : (
              trips.slice(0, 4).map((t) => (
                <Link
                  key={t.id}
                  to={`/modules/unified-trip-planner/${t.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:border-brand-400 dark:border-slate-800"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.trip_name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.destination_city ? `${t.destination_city}, ` : ''}{t.destination_country}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
