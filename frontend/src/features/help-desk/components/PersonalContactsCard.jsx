import { useRef, useState } from 'react';
import { Download, Pencil, PhoneCall, Plus, Star, Trash2, Upload, UserPlus } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { buildTelHref } from '../utils/emergencyDirectory';
import {
  exportPersonalContactsJson,
  parseImportedContactsJson,
  validatePersonalContact,
} from '../utils/personalContacts';

const EMPTY_FORM = {
  name: '',
  relationship: '',
  phone_number: '',
  notes: '',
  is_primary: false,
};

export function PersonalContactsCard({
  contacts = [],
  onSave,
  onDelete,
  onSetPrimary,
  onImport,
}) {
  const fileInputRef = useRef(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [importFeedback, setImportFeedback] = useState(null);

  function openNew() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, is_primary: contacts.length === 0 });
    setErrors({});
    setFormOpen(true);
  }

  function openEdit(contact) {
    setEditingId(contact.id);
    setForm({
      name: contact.name,
      relationship: contact.relationship || '',
      phone_number: contact.phone_number,
      notes: contact.notes || '',
      is_primary: Boolean(contact.is_primary),
    });
    setErrors({});
    setFormOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validatePersonalContact(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    await onSave(form, editingId);
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormOpen(false);
  }

  function handleExport() {
    const json = exportPersonalContactsJson(contacts);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'safargo-emergency-contacts.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFeedback(null);
    try {
      const text = await file.text();
      const parsed = parseImportedContactsJson(text);
      if (parsed.error) {
        setImportFeedback({ variant: 'error', text: parsed.error });
      } else {
        onImport(parsed.contacts);
        setImportFeedback({
          variant: 'success',
          text: `Imported ${parsed.contacts.length} contact(s)${parsed.skipped ? ` (${parsed.skipped} invalid skipped)` : ''}.`,
        });
      }
    } catch {
      setImportFeedback({ variant: 'error', text: 'Could not read the selected file.' });
    } finally {
      e.target.value = '';
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Personal Emergency Contacts
            </CardTitle>
            <CardDescription>
              Stored securely in your user-scoped offline storage (and synced to Supabase when signed in online).
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={handleExport} disabled={contacts.length === 0}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export
            </Button>
            <Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button size="sm" onClick={openNew}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Contact
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {importFeedback && (
          <Alert variant={importFeedback.variant}>{importFeedback.text}</Alert>
        )}

        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="grid gap-3 rounded-xl border border-brand-200 bg-brand-50/40 p-4 sm:grid-cols-2 dark:border-brand-800/60 dark:bg-brand-950/20"
          >
            <Input
              label="Full Name"
              required
              placeholder="e.g. Mom, Travel Partner"
              value={form.name}
              error={errors.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              label="Phone Number"
              type="tel"
              required
              placeholder="+91 98765 43210"
              value={form.phone_number}
              error={errors.phone_number}
              onChange={(e) => setForm((f) => ({ ...f, phone_number: e.target.value }))}
            />
            <Input
              label="Relationship"
              placeholder="Family, Friend, Doctor..."
              value={form.relationship}
              onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))}
            />
            <Input
              label="Notes (Optional)"
              placeholder="Blood group, city, languages..."
              value={form.notes}
              error={errors.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
            <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2 dark:text-slate-300">
              <input
                type="checkbox"
                checked={form.is_primary}
                onChange={(e) => setForm((f) => ({ ...f, is_primary: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-brand-700"
              />
              Set as primary emergency contact
            </label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button type="submit" size="sm">
                {editingId ? 'Save Changes' : 'Save Contact'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setFormOpen(false);
                  setEditingId(null);
                  setErrors({});
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {contacts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            No personal emergency contacts added yet. Add a family member or trusted contact so you can call them in one tap even offline.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {contacts.map((contact) => {
              const telHref = buildTelHref(contact.phone_number);
              return (
                <div
                  key={contact.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {contact.is_primary && (
                        <Badge variant="brand" className="gap-1">
                          <Star className="h-3 w-3" aria-hidden="true" />
                          Primary
                        </Badge>
                      )}
                      {contact.relationship && <Badge variant="neutral">{contact.relationship}</Badge>}
                      <Badge variant={contact._syncState === 'synced' ? 'success' : 'neutral'}>
                        {contact._syncState === 'synced' ? 'Synced' : 'Offline Local'}
                      </Badge>
                    </div>
                    <h3 className="mt-2 font-semibold text-slate-900 dark:text-slate-100">
                      {contact.name}
                    </h3>
                    <p className="font-mono text-sm text-slate-600 dark:text-slate-300">
                      {contact.phone_number}
                    </p>
                    {contact.notes && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{contact.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    {telHref && (
                      <a
                        href={telHref}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                      >
                        <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                        Call
                      </a>
                    )}
                    {!contact.is_primary && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onSetPrimary(contact.id)}
                        aria-label={`Set ${contact.name} as primary`}
                      >
                        <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        Make Primary
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(contact)}
                      aria-label={`Edit ${contact.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onDelete(contact.id)}
                      aria-label={`Remove ${contact.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
