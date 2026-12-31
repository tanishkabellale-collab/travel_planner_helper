import { useState } from 'react';
import { Mail, MessageSquare, UserPlus, X } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import {
  getEffectiveInvitationStatus,
  getRolePermissions,
  validateInvitationEmail,
} from '../utils/collaboration';

const STATUS_BADGE = {
  pending: 'warning',
  accepted: 'success',
  revoked: 'neutral',
  expired: 'danger',
};

export function GroupCollaborationCard({
  invitations = [],
  sharedNotes = [],
  currentRole = 'owner',
  onInvite,
  onRevokeInvite,
  onAddNote,
}) {
  const perms = getRolePermissions(currentRole);

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [emailError, setEmailError] = useState('');

  const [noteText, setNoteText] = useState('');

  function handleInvite(e) {
    e.preventDefault();
    const err = validateInvitationEmail(email);
    if (err) {
      setEmailError(err);
      return;
    }
    setEmailError('');
    const expiresAt = new Date(Date.now() + 7 * 86_400_000).toISOString();
    onInvite({
      id: `inv-${Date.now()}`,
      email: email.trim().toLowerCase(),
      role,
      status: 'pending',
      created_at: new Date().toISOString(),
      expires_at: expiresAt,
    });
    setEmail('');
  }

  function handleAddNote(e) {
    e.preventDefault();
    const text = noteText.trim();
    if (!text) return;
    onAddNote({
      id: `note-${Date.now()}`,
      author_label: currentRole === 'owner' ? 'Owner' : currentRole,
      content: text,
      created_at: new Date().toISOString(),
    });
    setNoteText('');
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Invitations & RBAC */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Group Collaboration &amp; Invites
            </CardTitle>
            <Badge variant="brand" className="capitalize">Role: {currentRole}</Badge>
          </div>
          <CardDescription>
            Manage editor/viewer invitations with expiry tracking.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="info">
            When signed in online, invitation records (with SHA-256 hashed tokens) are stored in Supabase <code>trip_invitations</code>; offline edits remain local drafts. Live email delivery still requires configuring an email provider.
          </Alert>

          {perms.canManageMembers && (
            <form onSubmit={handleInvite} className="grid gap-2 sm:grid-cols-[1fr_120px_auto] sm:items-end">
              <Input
                label="Traveller Email"
                type="email"
                placeholder="friend@example.com"
                value={email}
                error={emailError}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Select
                label="Role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </Select>
              <Button type="submit" size="sm">
                <Mail className="h-4 w-4" aria-hidden="true" />
                Invite
              </Button>
            </form>
          )}

          {invitations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No invitations created yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
              {invitations.map((inv) => {
                const effStatus = getEffectiveInvitationStatus(inv);
                return (
                  <li key={inv.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {inv.email}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Role: {inv.role}
                        {inv.expires_at ? ` · Expires ${new Date(inv.expires_at).toLocaleDateString()}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={STATUS_BADGE[effStatus] || 'neutral'}>{effStatus}</Badge>
                      {perms.canManageMembers && effStatus === 'pending' && (
                        <button
                          type="button"
                          aria-label={`Revoke invite for ${inv.email}`}
                          onClick={() => onRevokeInvite(inv.id)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Shared Trip Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Shared Trip Notes
          </CardTitle>
          <CardDescription>
            Quick planning notes visible to trip collaborators.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {perms.canEditTrip && (
            <form onSubmit={handleAddNote} className="flex gap-2">
              <Input
                aria-label="Add shared trip note"
                placeholder="Share a reminder, flight note, or restaurant idea..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                containerClassName="flex-1"
              />
              <Button type="submit" size="sm">
                Post
              </Button>
            </form>
          )}

          {sharedNotes.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No shared notes yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {sharedNotes.map((n) => (
                <li
                  key={n.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <p className="text-slate-800 dark:text-slate-100">{n.content}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {n.author_label} · {new Date(n.created_at).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
