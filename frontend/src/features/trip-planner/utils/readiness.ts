import type { TripBooking } from './bookings';
import type { TripRecord } from './planner';

export type ChecklistCategory = 'packing' | 'document' | 'booking' | 'preparation';

export interface TripChecklistItem {
  id: string;
  title: string;
  category: ChecklistCategory;
  completed: boolean;
  due_date?: string | null;
  notes?: string;
}

export interface ContingencyPlan {
  backup_accommodation?: string;
  alternative_transport?: string;
  emergency_budget?: number;
  backup_activities?: string;
  emergency_contacts_note?: string;
  local_instructions?: string;
}

export interface ReadinessSummary {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  missingDocuments: number;
  upcomingDeadlines: number;
  readinessPct: number;
}

export interface RiskWarning {
  code:
    | 'MISSING_EMERGENCY_CONTACTS'
    | 'MISSING_BACKUP_STAY'
    | 'MISSING_BACKUP_TRANSPORT'
    | 'UNCONFIRMED_BOOKINGS'
    | 'INCOMPLETE_DOCUMENTS'
    | 'LOW_EMERGENCY_BUDGET';
  severity: 'info' | 'warning' | 'danger';
  message: string;
}

export function computeReadinessSummary(
  checklist: TripChecklistItem[] = [],
  todayIso: string = new Date().toISOString().slice(0, 10)
): ReadinessSummary {
  const totalTasks = checklist.length;
  const completedTasks = checklist.filter((i) => i.completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const missingDocuments = checklist.filter((i) => i.category === 'document' && !i.completed).length;

  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const weekMs = todayMs + 7 * 86_400_000;
  const upcomingDeadlines = checklist.filter((i) => {
    if (i.completed || !i.due_date) return false;
    const due = Date.parse(`${i.due_date.slice(0, 10)}T00:00:00Z`);
    return Number.isFinite(due) && due >= todayMs && due <= weekMs;
  }).length;

  const readinessPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    missingDocuments,
    upcomingDeadlines,
    readinessPct,
  };
}

export function evaluateTripRisks({
  trip,
  bookings = [],
  checklist = [],
  contingency = {},
}: {
  trip: Pick<TripRecord, 'target_budget' | 'primary_currency'>;
  bookings?: TripBooking[];
  checklist?: TripChecklistItem[];
  contingency?: ContingencyPlan;
}): RiskWarning[] {
  const warnings: RiskWarning[] = [];

  if (!String(contingency.emergency_contacts_note || '').trim()) {
    warnings.push({
      code: 'MISSING_EMERGENCY_CONTACTS',
      severity: 'warning',
      message: 'No personal emergency contact note added. Review verified official portals in Feature #20.',
    });
  }

  if (!String(contingency.backup_accommodation || '').trim()) {
    warnings.push({
      code: 'MISSING_BACKUP_STAY',
      severity: 'info',
      message: 'Consider noting a backup accommodation option in case of cancellation or delay.',
    });
  }

  if (!String(contingency.alternative_transport || '').trim()) {
    warnings.push({
      code: 'MISSING_BACKUP_TRANSPORT',
      severity: 'info',
      message: 'Consider recording an alternative transport option for critical transfers.',
    });
  }

  const unconfirmed = bookings.filter(
    (b) => b.booking_status === 'planned' || b.booking_status === 'pending'
  ).length;
  if (unconfirmed > 0) {
    warnings.push({
      code: 'UNCONFIRMED_BOOKINGS',
      severity: 'warning',
      message: `${unconfirmed} booking(s) are still unconfirmed (planned or pending).`,
    });
  }

  const missingDocs = checklist.filter((i) => i.category === 'document' && !i.completed).length;
  if (missingDocs > 0) {
    warnings.push({
      code: 'INCOMPLETE_DOCUMENTS',
      severity: 'danger',
      message: `${missingDocs} required document checklist item(s) are still incomplete.`,
    });
  }

  const target = Number(trip.target_budget || 0);
  const emergency = Number(contingency.emergency_budget || 0);
  if (target > 0 && emergency < target * 0.1) {
    warnings.push({
      code: 'LOW_EMERGENCY_BUDGET',
      severity: 'warning',
      message: `Emergency budget (${emergency.toFixed(0)} ${trip.primary_currency}) is below 10% of your target budget.`,
    });
  }

  return warnings;
}
