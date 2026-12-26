import { useEffect, useState } from 'react';
import { CheckCircle2, Download, RefreshCw, Trash2 } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Alert } from '../../../components/ui/Alert';
import { Card, CardContent } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { downloadLanguagePack, upsertOfflinePackRecord, removeOfflinePackRecord } from '../api';
import {
  deleteOfflinePack,
  enqueueSyncMutation,
  listOfflinePacks,
  saveOfflinePack,
} from '../offline/indexedDb';
import { useAuth } from '../../../contexts/AuthContext';
import { usePhrasebookState } from '../hooks/usePhrasebookState';

export function OfflinePacksPage() {
  const { accessToken } = useAuth();
  const state = usePhrasebookState();
  const [packs, setPacks] = useState([]);
  const [busyCode, setBusyCode] = useState('');
  const [notice, setNotice] = useState(null);

  async function refreshPacks() {
    const rows = await listOfflinePacks().catch(() => []);
    setPacks(rows);
  }

  useEffect(() => {
    refreshPacks();
  }, []);

  async function handleDownload(code) {
    setBusyCode(code);
    setNotice(null);
    try {
      const pack = await downloadLanguagePack(code);
      await saveOfflinePack(pack);
      if (accessToken) {
        const metaPayload = {
          language_code: pack.language.code,
          pack_version: pack.pack_version,
          phrase_count: pack.phrase_count,
        };
        await upsertOfflinePackRecord(accessToken, metaPayload).catch(() =>
          enqueueSyncMutation('pack:upsert', metaPayload)
        );
      }
      await refreshPacks();
      setNotice({
        variant: 'success',
        message: `Downloaded ${pack.language.name} (${pack.phrase_count} phrases) to IndexedDB for offline use.`,
      });
    } catch (err) {
      setNotice({
        variant: 'error',
        message: err.message || 'Could not download offline pack.',
      });
    } finally {
      setBusyCode('');
    }
  }

  async function handleDelete(code) {
    await deleteOfflinePack(code);
    if (accessToken) {
      await removeOfflinePackRecord(accessToken, code).catch(() =>
        enqueueSyncMutation('pack:remove', { languageCode: code })
      );
    }
    await refreshPacks();
    setNotice({ variant: 'info', message: `Removed offline pack for ${code}.` });
  }

  async function handleSyncNow() {
    const summary = await state.syncNow();
    await refreshPacks();
    if (summary) {
      setNotice({
        variant: 'success',
        message: `Sync complete: ${summary.updatedCount} pack(s) updated, ${summary.flushed} queued action(s) synced.`,
      });
    }
  }

  const downloadedMap = new Map(packs.map((p) => [p.languageCode, p]));

  return (
    <PhrasebookShell
      selectedLanguage={state.selectedLanguage}
      onLanguageChange={state.setSelectedLanguage}
      languages={state.languages}
    >
      <PageHeader
        badge={<Badge variant="brand">IndexedDB + Service Worker</Badge>}
        title="Offline Language Packs"
        description="Download language packs to your browser's IndexedDB so you can search and display phrases without internet access. Packs & queued changes sync automatically when connectivity returns."
        actions={
          <Button
            size="sm"
            variant="secondary"
            isLoading={state.isSyncing}
            onClick={handleSyncNow}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Sync now
            {state.pendingSyncCount > 0 ? ` (${state.pendingSyncCount})` : ''}
          </Button>
        }
      />

      {notice && <Alert variant={notice.variant}>{notice.message}</Alert>}

      {state.languages.length === 0 ? (
        <EmptyState
          icon={Download}
          title="No languages available to download"
          description="Connect the FastAPI + Supabase backend to download language packs for offline use."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {state.languages.map((lang) => {
            const downloaded = downloadedMap.get(lang.code);
            return (
              <Card key={lang.code}>
                <CardContent className="flex items-center justify-between gap-4 pt-5 pb-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {lang.name} ({lang.native_name})
                      </h2>
                      {downloaded && (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Saved
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {downloaded
                        ? `${downloaded.phraseCount} phrases · v${downloaded.packVersion}`
                        : 'Not downloaded yet'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={downloaded ? 'secondary' : 'primary'}
                      isLoading={busyCode === lang.code}
                      onClick={() => handleDownload(lang.code)}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {downloaded ? 'Update' : 'Download'}
                    </Button>
                    {downloaded && (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${lang.name} offline pack`}
                        onClick={() => handleDelete(lang.code)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </PhrasebookShell>
  );
}
