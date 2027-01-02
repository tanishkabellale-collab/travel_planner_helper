import { useMemo, useState } from 'react';
import { ExternalLink, PhoneCall } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { PersonalContactsCard } from '../components/PersonalContactsCard';
import {
  CONTACT_SOURCE_META,
  EMERGENCY_CATEGORIES,
  EMERGENCY_CATEGORY_MAP,
  OFFICIAL_PORTAL_LINKS,
} from '../constants';
import { useHelpDesk } from '../context/HelpDeskContext';
import {
  buildTelHref,
  EMERGENCY_DIRECTORY_VERSION,
  filterDirectoryEntries,
} from '../utils/emergencyDirectory';

export function EmergencyContactsPage() {
  const {
    contacts,
    personalContacts,
    savePersonalContact,
    deletePersonalContact,
    setPrimaryPersonalContact,
    importPersonalContacts,
  } = useHelpDesk();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [scope, setScope] = useState('');

  const filtered = useMemo(
    () => filterDirectoryEntries(contacts, { search, category, scope }),
    [contacts, search, category, scope]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="danger">Verified Directory · Offline Bundled</Badge>}
        title="Emergency Contacts & Local Helplines"
        description={`Official verified Indian emergency numbers (directory v${EMERGENCY_DIRECTORY_VERSION}) available offline, plus your private personal emergency contacts.`}
      />

      <Alert variant="warning" title="Verification & availability notice">
        Every telephone number listed below is sourced from an official Government of India portal with its verification date. National services differ from state-dependent services (for example, <strong>181</strong> is operational in all States/UTs except West Bengal). Calling opens your device dialer — Safar Go does not confirm call connection or dispatch responders.
      </Alert>

      {/* Personal Emergency Contacts Manager */}
      <PersonalContactsCard
        contacts={personalContacts}
        onSave={savePersonalContact}
        onDelete={deletePersonalContact}
        onSetPrimary={setPrimaryPersonalContact}
        onImport={importPersonalContacts}
      />

      {/* Filter Bar */}
      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Search Helplines"
              placeholder="112, women, cyber, rail, tourist..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              label="Category"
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
            <Select
              label="Availability Scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
            >
              <option value="">All scopes</option>
              <option value="national">National</option>
              <option value="state_dependent">State-dependent</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={PhoneCall}
          title="No matching emergency contacts"
          description="Clear or adjust your filters to view all verified official helplines."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((contact) => {
            const sourceMeta =
              CONTACT_SOURCE_META[contact.source_classification] || CONTACT_SOURCE_META.unverified;
            const telHref = buildTelHref(contact.phone_number);
            const altTelHref = buildTelHref(contact.alternate_number);
            return (
              <Card key={contact.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={sourceMeta.variant}>{sourceMeta.label}</Badge>
                    <Badge variant={contact.scope === 'national' ? 'brand' : 'warning'}>
                      {contact.scope === 'national' ? 'National' : 'State-dependent'}
                    </Badge>
                    {contact.is_bundled_offline && (
                      <Badge variant="neutral">Offline Bundled</Badge>
                    )}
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
                  <div className="flex flex-wrap gap-2">
                    {telHref && (
                      <a
                        href={telHref}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white ${
                          contact.is_primary_sos
                            ? 'bg-rose-600 hover:bg-rose-700'
                            : 'bg-brand-700 hover:bg-brand-800'
                        }`}
                      >
                        <PhoneCall className="h-4 w-4" aria-hidden="true" />
                        Call {contact.phone_number}
                      </a>
                    )}
                    {altTelHref && (
                      <a
                        href={altTelHref}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        Alt: {contact.alternate_number}
                      </a>
                    )}
                  </div>

                  {contact.description && (
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {contact.description}
                    </p>
                  )}

                  {contact.availability_notes && (
                    <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600 dark:bg-slate-950/60 dark:text-slate-400">
                      <strong>Availability:</strong> {contact.availability_notes}
                    </p>
                  )}

                  {contact.quick_guidance?.length > 0 && (
                    <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                      {contact.quick_guidance.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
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
                      <span>Verified: {contact.last_verified_at.slice(0, 10)}</span>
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
            Verify international embassy and consular contacts directly from official government portals.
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
