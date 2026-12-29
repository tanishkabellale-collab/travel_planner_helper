import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Lock, Trash2, UploadCloud } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { ConfirmDeleteModal } from '../../cost-calculator/components/ConfirmDeleteModal';
import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_MAP } from '../constants';
import { useHelpDesk } from '../context/HelpDeskContext';
import { formatFileSize, validateDocumentUpload } from '../utils/helpDeskUtils';

export function DocumentVaultPage() {
  const {
    documents,
    trips,
    canPersist,
    isMutating,
    uploadDocument,
    getSignedDownloadUrl,
    removeDocument,
  } = useHelpDesk();

  const [documentName, setDocumentName] = useState('');
  const [category, setCategory] = useState('passport');
  const [tripId, setTripId] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [errors, setErrors] = useState({});

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (filterCategory && d.category !== filterCategory) return false;
      if (q && !String(d.document_name || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [documents, filterCategory, search]);

  async function handleUpload(e) {
    e.preventDefault();
    const validationErrors = validateDocumentUpload({
      file: selectedFile,
      documentName,
      category,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    try {
      await uploadDocument({
        file: selectedFile,
        documentName,
        category,
        tripId: tripId || null,
      });
      setDocumentName('');
      setSelectedFile(null);
      setTripId('');
    } catch {
      // Surfaced via HelpDeskShell.
    }
  }

  async function handleDownload(doc) {
    try {
      const signedUrl = await getSignedDownloadUrl(doc.storage_path);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // Error surfaced cleanly without leaking paths.
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="brand">Private Vault</Badge>}
        title="Secure Personal Document Vault"
        description="Store passports, visas, tickets, and insurance policies in a private Supabase Storage bucket using short-expiry signed URLs."
      />

      <Alert variant="info" title="Security protections">
        Files are restricted to <strong>PDF, JPEG, or PNG up to 10 MB</strong>, stored in the private{' '}
        <code className="rounded bg-sky-100 px-1 text-xs dark:bg-sky-900/50">travel-documents</code> bucket under your user ID path, and accessed only via short-lived (60-second) signed URLs. Documents are never cached in browser localStorage.
      </Alert>

      {!canPersist && (
        <Alert variant="warning" title="Persistent secure storage unavailable">
          Document uploads are disabled until Supabase is configured and you are signed in. We never simulate private document uploads as saved.{' '}
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        {/* Upload Form */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UploadCloud className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Upload Document
            </CardTitle>
            <CardDescription>Encrypted private upload to your personal vault.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              <Input
                label="Document Name"
                required
                placeholder="e.g. Passport Bio Page"
                value={documentName}
                error={errors.documentName}
                onChange={(e) => setDocumentName(e.target.value)}
                disabled={!canPersist}
              />

              <Select
                label="Category"
                value={category}
                error={errors.category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={!canPersist}
              >
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>

              <Select
                label="Associated Trip (Optional)"
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                disabled={!canPersist}
              >
                <option value="">None</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.trip_name}
                  </option>
                ))}
              </Select>

              <div className="space-y-1.5">
                <label
                  htmlFor="vault-file"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  File (PDF, JPEG, PNG · max 10 MB)
                </label>
                <input
                  id="vault-file"
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  disabled={!canPersist}
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-brand-800 hover:file:bg-brand-100 disabled:opacity-50 dark:text-slate-300 dark:file:bg-brand-950 dark:file:text-brand-300"
                />
                {errors.file && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {errors.file}
                  </p>
                )}
              </div>

              <Button type="submit" isLoading={isMutating} disabled={!canPersist} className="w-full">
                <Lock className="h-4 w-4" aria-hidden="true" />
                Upload to Private Vault
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Document List */}
        <Card>
          <CardHeader>
            <CardTitle>Stored Documents ({filteredDocs.length})</CardTitle>
            <CardDescription>Search and filter your private files.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Search"
                placeholder="Passport, visa, ticket..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Select
                label="Category Filter"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="">All categories</option>
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>

            {filteredDocs.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No documents stored"
                description={
                  canPersist
                    ? 'Upload travel documents on the left for private, trip-linked access.'
                    : 'Sign in with Supabase configured to upload and manage private documents.'
                }
                className="py-10"
              />
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {filteredDocs.map((doc) => {
                  const linkedTrip = trips.find((t) => t.id === doc.trip_id);
                  return (
                    <div
                      key={doc.id}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="brand">{DOCUMENT_CATEGORY_MAP[doc.category] || doc.category}</Badge>
                          <span className="text-[11px] text-slate-500">
                            {formatFileSize(doc.file_size_bytes)}
                          </span>
                        </div>
                        <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                          {doc.document_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Uploaded {new Date(doc.created_at).toLocaleDateString()}
                          {linkedTrip ? ` · Trip: ${linkedTrip.trip_name}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleDownload(doc)}
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Open
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${doc.document_name}`}
                          onClick={() => setPendingDelete(doc)}
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDeleteModal
        isOpen={Boolean(pendingDelete)}
        title="Delete private document"
        description={`Permanently delete "${pendingDelete?.document_name}" from private storage and your vault?`}
        isLoading={isMutating}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) {
            await removeDocument(pendingDelete);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
