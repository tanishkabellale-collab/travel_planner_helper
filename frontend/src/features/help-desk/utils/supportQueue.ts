/**
 * Resilient offline support-case queue with idempotency keys,
 * user-scoped isolation, retry limits, and explicit sync statuses.
 *
 * IMPORTANT: Never claim a queued case is submitted to the server until
 * the backend confirms persistence. Never use this queue to imply that
 * emergency services have been dispatched.
 */

export type QueuedCaseStatus = 'pending' | 'syncing' | 'synced' | 'failed';

export interface SupportCasePayload {
  trip_id?: string | null;
  category: string;
  title: string;
  description: string;
  country: string;
  city?: string;
  incident_date: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  preferred_contact_method?: 'email' | 'phone' | 'in_app_note';
  attachment_document_id?: string | null;
}

export interface QueuedSupportCase {
  client_request_id: string;
  user_id: string | null;
  payload: SupportCasePayload;
  sync_status: QueuedCaseStatus;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  server_id: string | null;
  created_at: string;
  updated_at: string;
  next_retry_at: string | null;
}

export const SUPPORT_QUEUE_STORAGE_PREFIX = 'safargo_helpnow_case_queue_v1';
export const DEFAULT_MAX_RETRY_ATTEMPTS = 5;

export function getSupportQueueStorageKey(userId: string | null | undefined): string {
  const scope = userId && String(userId).trim() ? String(userId).trim() : 'guest';
  return `${SUPPORT_QUEUE_STORAGE_PREFIX}_${scope}`;
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function computeRetryDelayMs(attempts: number): number {
  const bounded = Math.max(0, Math.min(attempts, 6));
  return Math.min(1000 * 2 ** bounded, 60_000);
}

export function createQueuedSupportCase(
  payload: SupportCasePayload,
  userId: string | null | undefined,
  existingKey?: string
): QueuedSupportCase {
  const now = new Date().toISOString();
  return {
    client_request_id: existingKey || generateIdempotencyKey(),
    user_id: userId || null,
    payload: {
      ...payload,
      title: String(payload.title || '').trim(),
      description: String(payload.description || '').trim(),
      country: String(payload.country || '').trim(),
      city: String(payload.city || '').trim(),
    },
    sync_status: 'pending',
    attempts: 0,
    max_attempts: DEFAULT_MAX_RETRY_ATTEMPTS,
    last_error: null,
    server_id: null,
    created_at: now,
    updated_at: now,
    next_retry_at: null,
  };
}

export function readSupportQueue(userId: string | null | undefined): QueuedSupportCase[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getSupportQueueStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QueuedSupportCase =>
        Boolean(item && typeof item.client_request_id === 'string' && item.payload)
    );
  } catch {
    return [];
  }
}

export function writeSupportQueue(
  items: ReadonlyArray<QueuedSupportCase>,
  userId: string | null | undefined
): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.setItem(getSupportQueueStorageKey(userId), JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function enqueueSupportCase(
  existing: ReadonlyArray<QueuedSupportCase>,
  nextItem: QueuedSupportCase
): QueuedSupportCase[] {
  // Prevent duplicates by idempotency key.
  if (existing.some((item) => item.client_request_id === nextItem.client_request_id)) {
    return [...existing];
  }
  return [nextItem, ...existing];
}

export interface SyncQueueOptions {
  submit: (item: QueuedSupportCase) => Promise<{ id: string }>;
  isAuthError?: (err: unknown) => boolean;
  nowMs?: number;
  forceRetry?: boolean;
}

export interface SyncQueueResult {
  items: QueuedSupportCase[];
  syncedRecords: Array<{ client_request_id: string; server_id: string }>;
  syncedCount: number;
  failedCount: number;
  authError: string | null;
}

/**
 * Processes pending/retryable items sequentially to avoid thundering-herd retries.
 * Stops early on session-expiry/authorization errors so items remain safely queued.
 */
export async function processSupportQueue(
  queue: ReadonlyArray<QueuedSupportCase>,
  options: SyncQueueOptions
): Promise<SyncQueueResult> {
  const nowMs = options.nowMs ?? Date.now();
  const isAuthError =
    options.isAuthError ??
    ((err: unknown) => {
      const e = err as { status?: number; code?: string } | null;
      return e?.status === 401 || e?.status === 403 || e?.code === 'AUTH_EXPIRED' || e?.code === 'RLS_FORBIDDEN';
    });

  const nextItems: QueuedSupportCase[] = queue.map((item) => ({ ...item }));
  const syncedRecords: Array<{ client_request_id: string; server_id: string }> = [];
  let syncedCount = 0;
  let failedCount = 0;
  let authError: string | null = null;

  for (let i = 0; i < nextItems.length; i += 1) {
    const item = nextItems[i];
    if (item.sync_status === 'synced') continue;
    if (!options.forceRetry && item.sync_status === 'failed' && item.attempts >= item.max_attempts) {
      continue;
    }
    if (
      !options.forceRetry &&
      item.next_retry_at &&
      Date.parse(item.next_retry_at) > nowMs
    ) {
      continue;
    }

    item.sync_status = 'syncing';
    item.updated_at = new Date(nowMs).toISOString();

    try {
      const saved = await options.submit(item);
      item.sync_status = 'synced';
      item.server_id = saved.id;
      item.last_error = null;
      item.next_retry_at = null;
      item.updated_at = new Date().toISOString();
      syncedRecords.push({ client_request_id: item.client_request_id, server_id: saved.id });
      syncedCount += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed.';
      item.attempts += 1;
      item.sync_status = 'failed';
      item.last_error = message;
      item.updated_at = new Date().toISOString();
      item.next_retry_at = new Date(nowMs + computeRetryDelayMs(item.attempts)).toISOString();
      failedCount += 1;

      if (isAuthError(err)) {
        authError = 'Your session expired or lacks permission. Sign in again to synchronize pending cases.';
        break;
      }
    }
  }

  return {
    items: nextItems,
    syncedRecords,
    syncedCount,
    failedCount,
    authError,
  };
}
