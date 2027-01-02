import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, History } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { INCIDENT_CATEGORY_MAP, INCIDENT_STATUS_META } from '../constants';
import { useHelpDesk } from '../context/HelpDeskContext';
import { getEscalationGuidance } from '../utils/helpDeskUtils';

export function IncidentDetailsPage() {
  const { incidentId } = useParams();
  const {
    incidents,
    activityByIncident,
    isMutating,
    loadIncidentActivity,
    appendIncidentUpdate,
  } = useHelpDesk();
  const incident = incidents.find((i) => i.id === incidentId);
  const activity = activityByIncident[incidentId] || [];

  const [updateNote, setUpdateNote] = useState(incident?.additional_updates || '');

  useEffect(() => {
    if (incidentId) {
      loadIncidentActivity(incidentId);
    }
  }, [incidentId, loadIncidentActivity]);

  if (!incident) {
    return (
      <EmptyState
        title="Incident not found"
        description="This incident may not exist or belongs to another account."
        action={
          <Button as={Link} to="/modules/travel-help-desk">
            Back to Help Now
          </Button>
        }
      />
    );
  }

  const statusMeta = INCIDENT_STATUS_META[incident.status] || INCIDENT_STATUS_META.submitted;
  const guidance = getEscalationGuidance(incident.category, incident.severity);

  async function handleSaveNote(e) {
    e.preventDefault();
    await appendIncidentUpdate(incident.id, { additional_updates: updateNote });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>}
        title={incident.title}
        description={`${INCIDENT_CATEGORY_MAP[incident.category] || incident.category} · ${incident.city ? `${incident.city}, ` : ''}${incident.country} · ${incident.incident_date}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button as={Link} to="/modules/travel-help-desk" variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Help Now
            </Button>
            {incident.status !== 'closed' && (
              <Button
                variant="secondary"
                size="sm"
                isLoading={isMutating}
                onClick={() => appendIncidentUpdate(incident.id, { status: 'closed' })}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Mark Closed
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Incident Summary</CardTitle>
              <CardDescription>Severity: {incident.severity} · Contact: {incident.preferred_contact_method}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {incident.description}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Additional Information &amp; Notes</CardTitle>
              <CardDescription>Record reference numbers, follow-ups, or police report IDs.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveNote} className="space-y-3">
                <textarea
                  rows={4}
                  value={updateNote}
                  onChange={(e) => setUpdateNote(e.target.value)}
                  placeholder="Add updates or case reference numbers..."
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <Button type="submit" size="sm" isLoading={isMutating}>
                  Save Updates
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
                Case Activity History
              </CardTitle>
              <CardDescription>Append-only audit trail recorded in Supabase.</CardDescription>
            </CardHeader>
            <CardContent>
              {activity.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No activity entries recorded yet.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {activity.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {entry.summary}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {new Date(entry.created_at).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Escalation Guidance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant={guidance.isUrgent ? 'error' : 'info'}>{guidance.disclaimer}</Alert>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
              {guidance.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {guidance.links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-slate-50 dark:border-slate-800 dark:text-brand-400"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
