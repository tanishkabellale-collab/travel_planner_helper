import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckSquare, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { computeReadinessSummary, evaluateTripRisks } from '../utils/readiness';

export function ReadinessAndRiskCard({
  trip,
  bookings = [],
  checklist = [],
  contingency = {},
  onAddChecklistItem,
  onToggleChecklistItem,
  onRemoveChecklistItem,
  onUpdateContingency,
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('document');
  const [dueDate, setDueDate] = useState('');

  const readiness = useMemo(() => computeReadinessSummary(checklist), [checklist]);
  const risks = useMemo(
    () => evaluateTripRisks({ trip, bookings, checklist, contingency }),
    [trip, bookings, checklist, contingency]
  );

  function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    onAddChecklistItem({
      id: `chk-${Date.now()}`,
      title: title.trim(),
      category,
      completed: false,
      due_date: dueDate || null,
    });
    setTitle('');
    setDueDate('');
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Module 6: Travel Checklist & Readiness */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Trip Readiness &amp; Checklist
            </CardTitle>
            <Badge variant={readiness.readinessPct === 100 ? 'success' : 'brand'}>
              {readiness.readinessPct}% ready
            </Badge>
          </div>
          <CardDescription>
            {readiness.completedTasks}/{readiness.totalTasks} completed · {readiness.missingDocuments} missing doc(s)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-brand-600 transition-all"
              style={{ width: `${readiness.readinessPct}%` }}
            />
          </div>

          <form onSubmit={handleAdd} className="grid gap-2 sm:grid-cols-[1fr_130px_auto] sm:items-end">
            <Input
              label="Checklist Item"
              placeholder="e.g. Passport validity check"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="document">Document</option>
              <option value="packing">Packing</option>
              <option value="booking">Booking</option>
              <option value="preparation">Preparation</option>
            </Select>
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </Button>
          </form>

          {checklist.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
              {checklist.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => onToggleChecklistItem(item.id)}
                      className="h-4 w-4 rounded border-slate-300 text-brand-700"
                    />
                    <span className={item.completed ? 'truncate line-through text-slate-400' : 'truncate text-slate-900 dark:text-slate-100'}>
                      {item.title}
                    </span>
                    <Badge variant="neutral" className="capitalize">{item.category}</Badge>
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove ${item.title}`}
                    onClick={() => onRemoveChecklistItem(item.id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Button as={Link} to="/modules/travel-help-desk/documents" variant="secondary" size="sm">
            Open Secure Document Vault (Feature #20)
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </CardContent>
      </Card>

      {/* Module 7: Risk & Contingency Planning */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Contingency &amp; Risk Checklist
          </CardTitle>
          <CardDescription>
            Backup accommodation, transport, and emergency buffer checks. No live emergency dispatch.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            label="Backup Accommodation"
            placeholder="Alternative hotel/hostel name"
            value={contingency.backup_accommodation || ''}
            onChange={(e) => onUpdateContingency({ backup_accommodation: e.target.value })}
          />
          <Input
            label="Alternative Transport"
            placeholder="Backup train/bus/taxi option"
            value={contingency.alternative_transport || ''}
            onChange={(e) => onUpdateContingency({ alternative_transport: e.target.value })}
          />
          <Input
            label={`Emergency Budget Reserve (${trip.primary_currency})`}
            type="number"
            min="0"
            value={contingency.emergency_budget ?? ''}
            onChange={(e) => onUpdateContingency({ emergency_budget: Number(e.target.value || 0) })}
          />
          <Input
            label="Personal Emergency Contacts Note"
            placeholder="Family/insurer reference (no invented numbers)"
            value={contingency.emergency_contacts_note || ''}
            onChange={(e) => onUpdateContingency({ emergency_contacts_note: e.target.value })}
          />

          {risks.length > 0 && (
            <div className="space-y-2 pt-2">
              {risks.map((r) => (
                <Alert
                  key={r.code}
                  variant={r.severity === 'danger' ? 'error' : r.severity === 'warning' ? 'warning' : 'info'}
                >
                  {r.message}
                </Alert>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
