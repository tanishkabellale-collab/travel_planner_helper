/**
 * Personal emergency contacts manager with strict user-scoped local persistence
 * so contacts stay available offline without leaking between accounts.
 */

export interface PersonalEmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone_number: string;
  notes: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
  _syncState?: 'local_only' | 'synced' | 'pending_delete';
}

export interface PersonalContactInput {
  name: string;
  relationship?: string;
  phone_number: string;
  notes?: string;
  is_primary?: boolean;
}

export const PERSONAL_CONTACTS_STORAGE_PREFIX = 'safargo_helpnow_contacts_v1';

const PHONE_RE = /^\+?[\d\s().-]{3,24}$/;

export function getPersonalContactsStorageKey(userId: string | null | undefined): string {
  const scope = userId && String(userId).trim() ? String(userId).trim() : 'guest';
  return `${PERSONAL_CONTACTS_STORAGE_PREFIX}_${scope}`;
}

export function validatePersonalContact(input: Partial<PersonalContactInput>): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = String(input.name || '').trim();
  const phone = String(input.phone_number || '').trim();
  const notes = String(input.notes || '').trim();

  if (name.length < 2 || name.length > 80) {
    errors.name = 'Contact name must be between 2 and 80 characters.';
  }
  if (!phone || !PHONE_RE.test(phone) || phone.replace(/\D/g, '').length < 3) {
    errors.phone_number = 'Enter a valid phone number (at least 3 digits).';
  }
  if (notes.length > 300) {
    errors.notes = 'Notes must be 300 characters or fewer.';
  }
  return errors;
}

export function sanitizeContactRecord(raw: unknown): PersonalEmergencyContact | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const name = String(obj.name || '').trim();
  const phone = String(obj.phone_number || '').trim();
  if (Object.keys(validatePersonalContact({ name, phone_number: phone, notes: String(obj.notes || '') })).length > 0) {
    return null;
  }
  const now = new Date().toISOString();
  return {
    id:
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim().slice(0, 80)
        : `pc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    relationship: String(obj.relationship || '').trim().slice(0, 60),
    phone_number: phone,
    notes: String(obj.notes || '').trim().slice(0, 300),
    is_primary: Boolean(obj.is_primary),
    created_at: typeof obj.created_at === 'string' ? obj.created_at : now,
    updated_at: typeof obj.updated_at === 'string' ? obj.updated_at : now,
    _syncState:
      obj._syncState === 'synced' || obj._syncState === 'pending_delete' ? obj._syncState : 'local_only',
  };
}

export function normalizePrimaryContact(
  contacts: ReadonlyArray<PersonalEmergencyContact>
): PersonalEmergencyContact[] {
  let primarySeen = false;
  return contacts.map((c) => {
    if (c.is_primary && !primarySeen) {
      primarySeen = true;
      return c;
    }
    return c.is_primary ? { ...c, is_primary: false } : c;
  });
}

export function readPersonalContacts(userId: string | null | undefined): PersonalEmergencyContact[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getPersonalContactsStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const clean = parsed
      .map(sanitizeContactRecord)
      .filter((c): c is PersonalEmergencyContact => c !== null);
    return normalizePrimaryContact(clean);
  } catch {
    return [];
  }
}

export function writePersonalContacts(
  contacts: ReadonlyArray<PersonalEmergencyContact>,
  userId: string | null | undefined
): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    const normalized = normalizePrimaryContact(contacts);
    localStorage.setItem(getPersonalContactsStorageKey(userId), JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

export function clearPersonalContacts(userId: string | null | undefined): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(getPersonalContactsStorageKey(userId));
  } catch {
    // ignore storage errors
  }
}

export function exportPersonalContactsJson(
  contacts: ReadonlyArray<PersonalEmergencyContact>
): string {
  const payload = {
    schema: 'safargo.emergency_contacts.v1',
    exported_at: new Date().toISOString(),
    contacts: contacts.map((c) => ({
      name: c.name,
      relationship: c.relationship,
      phone_number: c.phone_number,
      notes: c.notes,
      is_primary: c.is_primary,
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedContactsJson(jsonText: string): {
  contacts: PersonalEmergencyContact[];
  skipped: number;
  error: string | null;
} {
  try {
    const parsed = JSON.parse(jsonText);
    const list: unknown[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.contacts)
        ? parsed.contacts
        : [];
    if (list.length === 0) {
      return { contacts: [], skipped: 0, error: 'No contacts array found in JSON file.' };
    }
    const valid: PersonalEmergencyContact[] = [];
    let skipped = 0;
    for (const item of list.slice(0, 100)) {
      const sanitized = sanitizeContactRecord(item);
      if (sanitized) {
        valid.push({ ...sanitized, _syncState: 'local_only' });
      } else {
        skipped += 1;
      }
    }
    if (valid.length === 0) {
      return { contacts: [], skipped, error: 'No valid emergency contacts found in the file.' };
    }
    return { contacts: normalizePrimaryContact(valid), skipped, error: null };
  } catch {
    return { contacts: [], skipped: 0, error: 'Invalid JSON file format.' };
  }
}
