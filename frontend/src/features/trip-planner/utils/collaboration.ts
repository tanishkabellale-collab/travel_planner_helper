export type CollaboratorRole = 'owner' | 'editor' | 'viewer';

export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

export interface TripInvitation {
  id: string;
  email: string;
  role: Exclude<CollaboratorRole, 'owner'>;
  status: InvitationStatus;
  created_at: string;
  expires_at?: string | null;
}

export interface SharedTripNote {
  id: string;
  author_label: string;
  content: string;
  created_at: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getRolePermissions(role: CollaboratorRole) {
  return {
    canView: true,
    canEditTrip: role === 'owner' || role === 'editor',
    canEditItinerary: role === 'owner' || role === 'editor',
    canManageMembers: role === 'owner',
    canDeleteTrip: role === 'owner',
  };
}

export function validateInvitationEmail(email: string): string | null {
  const clean = String(email || '').trim();
  if (!clean) return 'Email address is required.';
  if (!EMAIL_RE.test(clean)) return 'Enter a valid email address.';
  return null;
}

export function isInvitationExpired(inv: Pick<TripInvitation, 'expires_at' | 'status'>, nowMs = Date.now()): boolean {
  if (inv.status !== 'pending' || !inv.expires_at) return false;
  const exp = Date.parse(inv.expires_at);
  return Number.isFinite(exp) && exp < nowMs;
}

export function getEffectiveInvitationStatus(inv: TripInvitation, nowMs = Date.now()): InvitationStatus {
  if (isInvitationExpired(inv, nowMs)) return 'expired';
  return inv.status;
}
