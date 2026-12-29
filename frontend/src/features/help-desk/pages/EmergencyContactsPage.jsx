import { useMemo, useState } from 'react';
import { ExternalLink, PhoneCall } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import {
  CONTACT_SOURCE_META,
  EMERGENCY_CATEGORIES,
  EMERGENCY_CATEGORY_MAP,
  OFFICIAL_PORTAL_LINKS,
} from '../constants';
import { useHelpDesk } from '../context/HelpDeskContext';
import { filterEmergencyContacts } from '../utils/helpDeskUtils';

export function EmergencyContactsPage() {
  const { contacts } = useHelpDesk();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const filtered = useMemo(
    () => filterEmergencyContacts(contacts, { search, category }),
    [contacts, search, category]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="danger">Verified Directory</Badge>}
        title="Emergency Contacts & Local Helplines"
        description="Search published official emergency numbers and consular portals. No invented or unverified telephone numbers are displayed."
      />

      <Alert variant="warning" title="Data integrity policy">
        We never fabricate emergency telephone numbers or embassy contacts. Where verified contacts have not yet been populated in Supabase, use the official government portals below to confirm local numbers directly.
      </Alert>

      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Search by Country or City"
              placeholder="e.g. India, Japan, embassy..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              label="Emergency Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {EMERGENCY_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={PhoneCall}
          title="No verified database contacts available yet"
          description="Populate verified official records in public.emergency_contacts (with official source_url and verification timestamp) to display direct click-to-call numbers here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((contact) => {
            const sourceMeta =
              CONTACT_SOURCE_META[contact.source_classification] || CONTACT_SOURCE_META.unverified;
            return (
              <Card key={contact.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={sourceMeta.variant}>{sourceMeta.label}</Badge>
                    <Badge variant="neutral">
                      {EMERGENCY_CATEGORY_MAP[contact.category] || contact.category}
                    </Badge>
                  </div>
                  <CardTitle className="mt-2 text-base">{contact.contact_name}</CardTitle>
                  <CardDescription>
                    {contact.city}, {contact.country}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {contact.phone_number && (
                    <a
                      href={`tel:${contact.phone_number.replace(/[^+\d]/g, '')}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-800"
                    >
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                      Call {contact.phone_number}
                    </a>
                  )}
                  {contact.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">{contact.notes}</p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800">
                    <span>
                      Source:{' '}
                      {contact.source_url ? (
                        <a
                          href={contact.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline"
                        >
                          {contact.source_name}
                        </a>
                      ) : (
                        contact.source_name
                      )}
                    </span>
                    {contact.last_verified_at && (
                      <span>Verified: {new Date(contact.last_verified_at).toLocaleDateString()}</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Official Government & Consular Portals */}
      <Card>
        <CardHeader>
          <CardTitle>Official Government &amp; Consular Portals</CardTitle>
          <CardDescription>
            Always verify emergency and embassy contact numbers from official government sources.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {OFFICIAL_PORTAL_LINKS.map((portal) => (
            <a
              key={portal.url}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-brand-400 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
            >
              <div>
                <p className="text-xs font-medium text-brand-700 dark:text-brand-400">{portal.country}</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {portal.label}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{portal.note}</p>
              </div>
              <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            </a>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
