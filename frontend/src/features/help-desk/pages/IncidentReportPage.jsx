import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Send, ShieldAlert } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { INCIDENT_CATEGORIES, INCIDENT_SEVERITIES } from '../constants';
import { useHelpDesk } from '../context/HelpDeskContext';
import { getEscalationGuidance, validateIncidentForm } from '../utils/helpDeskUtils';

export function IncidentReportPage() {
  const navigate = useNavigate();
  const {
    trips,
    documents,
    queuedCases,
    canPersist,
    isAuthenticated,
    isSupabaseConfigured,
    isOnline,
    isMutating,
    submitIncident,
  } = useHelpDesk();

  const [form, setForm] = useState({
    category: 'lost_passport',
    title: '',
    description: '',
    trip_id: '',
    country: '',
    city: '',
    incident_date: new Date().toISOString().slice(0, 10),
    severity: 'medium',
    preferred_contact_method: 'email',
    attachment_document_id: '',
  });
  const [errors, setErrors] = useState({});

  const guidance = useMemo(
    () => getEscalationGuidance(form.category, form.severity),
    [form.category, form.severity]
  );

  const canQueueOffline = !canPersist && (!isSupabaseConfigured || isAuthenticated);
  const pendingItems = queuedCases.filter((c) => c.sync_status !== 'synced');

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validateIncidentForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    try {
      const result = await submitIncident(form);
      if (result?.queued) {
        setForm((f) => ({ ...f, title: '', description: '' }));
        return;
      }
      const id = result?.incident?.id || result?.id;
      if (id) {
        navigate(`/modules/travel-help-desk/incidents/${id}`);
      }
    } catch {
      // Error surfaced via HelpDeskShell.
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant={isOnline ? 'warning' : 'danger'}>{isOnline ? 'Support Case' : 'Offline Queue Mode'}</Badge>}
        title="Report an Incident & Escalation Assistant"
        description="Log a non-emergency travel issue with rule-based next steps. When offline, cases are queued locally with idempotency keys until reconnection."
      />

      {isSupabaseConfigured && !isAuthenticated && (
        <Alert variant="warning" title="Sign in required to save support cases">
          You can review escalation guidance and call emergency numbers (112, 181, 1930, 1363, 139) right now without signing in. Saving a private support case requires signing in.{' '}
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>
        </Alert>
      )}

      {!isOnline && canQueueOffline && (
        <Alert variant="warning" title="Offline queue active">
          This case will be saved locally as <strong>PENDING SYNC</strong> — it will <strong>not</strong> be sent to the server until you reconnect online. For urgent emergencies, call <strong>112</strong> directly.
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Support Case Details</CardTitle>
            <CardDescription>
              {canPersist
                ? <>Stored privately in Supabase with initial status <strong>submitted</strong>.</>
                : <>Queued locally with status <strong>pending sync</strong> until server confirmation.</>}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Incident Category"
                  value={form.category}
                  error={errors.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {INCIDENT_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Severity"
                  value={form.severity}
                  error={errors.severity}
                  onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))}
                >
                  {INCIDENT_SEVERITIES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </div>

              <Input
                label="Incident Title"
                required
                placeholder="Brief summary of the incident"
                value={form.title}
                error={errors.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="incident-desc"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Detailed Description <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="incident-desc"
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Describe what happened, when, and any reference numbers..."
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:ring-2 focus:ring-brand-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {errors.description && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  label="Country"
                  required
                  value={form.country}
                  error={errors.country}
                  onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                />
                <Input
                  label="City"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                />
                <Input
                  label="Incident Date"
                  type="date"
                  required
                  value={form.incident_date}
                  error={errors.incidentDate}
                  onChange={(e) => setForm((f) => ({ ...f, incident_date: e.target.value }))}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Related Trip (Optional)"
                  value={form.trip_id}
                  onChange={(e) => {
                    const nextTripId = e.target.value;
                    const trip = trips.find((t) => t.id === nextTripId);
                    setForm((f) => ({
                      ...f,
                      trip_id: nextTripId,
                      country: f.country || trip?.destination_country || '',
                      city: f.city || trip?.destination_city || '',
                    }));
                  }}
                >
                  <option value="">None</option>
                  {trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.trip_name} ({t.destination_country})
                    </option>
                  ))}
                </Select>

                <Select
                  label="Preferred Contact Method"
                  value={form.preferred_contact_method}
                  onChange={(e) => setForm((f) => ({ ...f, preferred_contact_method: e.target.value }))}
                >
                  <option value="email">Email</option>
                  <option value="phone">Phone</option>
                  <option value="in_app_note">In-app log only</option>
                </Select>
              </div>

              {documents.length > 0 && (
                <Select
                  label="Supporting Vault Document (Optional)"
                  value={form.attachment_document_id}
                  onChange={(e) => setForm((f) => ({ ...f, attachment_document_id: e.target.value }))}
                >
                  <option value="">None</option>
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.document_name}
                    </option>
                  ))}
                </Select>
              )}

              <Button
                type="submit"
                isLoading={isMutating}
                disabled={!canPersist && !canQueueOffline}
                className="min-h-[44px]"
              >
                {canPersist ? (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Submit Support Case
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    Queue Locally (Pending Sync)
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Rule-Based Escalation Assistant + Pending Queue */}
        <div className="space-y-6">
          <Card className="h-fit">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
                  Escalation Guidance
                </CardTitle>
                <Badge variant={guidance.isUrgent ? 'danger' : 'brand'}>
                  {guidance.isUrgent ? 'Urgent' : 'Rule-based'}
                </Badge>
              </div>
              <CardDescription>
                Structured recommended steps for your selected category and severity.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant={guidance.isUrgent ? 'error' : 'info'}>
                {guidance.disclaimer}
              </Alert>

              <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
                {guidance.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>

              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {guidance.links.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-slate-50 dark:border-slate-800 dark:text-brand-400 dark:hover:bg-slate-800"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          {pendingItems.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Pending Offline Queue ({pendingItems.length})</CardTitle>
                <CardDescription>
                  Waiting for connectivity and server confirmation.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {pendingItems.map((item) => (
                  <div
                    key={item.client_request_id}
                    className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs dark:border-amber-900/60 dark:bg-amber-950/25"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.payload.title}
                      </span>
                      <Badge variant={item.sync_status === 'failed' ? 'danger' : 'warning'}>
                        {item.sync_status}
                      </Badge>
                    </div>
                    {item.last_error && (
                      <p className="mt-1 text-rose-600">{item.last_error}</p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
