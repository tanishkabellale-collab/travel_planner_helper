import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Compass, ShieldAlert, Sparkles } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Alert } from '../../../components/ui/Alert';
import { Card, CardContent } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { PhraseItemCard } from '../components/PhraseItemCard';
import { PhraseSkeletonGrid } from '../components/PhraseSkeletonGrid';
import { ShowLocalModal } from '../components/ShowLocalModal';
import { TranslationWorkspaceCard } from '../components/TranslationWorkspaceCard';
import { TRAVEL_CONTEXTS } from '../constants';
import { fetchPhrases } from '../api';
import { listLocalRecent } from '../offline/indexedDb';
import { usePhrasebookState } from '../hooks/usePhrasebookState';
import { cn } from '../../../utils/cn';

export function PhrasebookHomePage() {
  const state = usePhrasebookState();
  const [context, setContext] = useState('airport');
  const [contextPhrases, setContextPhrases] = useState([]);
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const triggerReload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await fetchPhrases(
          { language: state.selectedLanguage, context, page_size: 6 },
          controller.signal
        );
        setContextPhrases(res.phrases || []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        const offline = await state.getOfflinePhrasesFallback();
        if (offline.length > 0) {
          setContextPhrases(
            offline.filter((p) => (p.context_tags || []).includes(context)).slice(0, 6)
          );
        } else {
          setContextPhrases([]);
          setLoadError(err.message || 'Unable to load phrases from backend API.');
        }
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [state.selectedLanguage, context, reloadKey, state.getOfflinePhrasesFallback]);

  useEffect(() => {
    listLocalRecent()
      .then((rows) => setRecentItems(rows.slice(0, 4)))
      .catch(() => {});
  }, [state.showLocalPhrase]);

  return (
    <PhrasebookShell
      selectedLanguage={state.selectedLanguage}
      onLanguageChange={state.setSelectedLanguage}
      languages={state.languages}
    >
      <PageHeader
        badge={<Badge variant="brand">Feature 9 · Smart Travel Phrasebook</Badge>}
        title="Smart Travel Phrasebook"
        description="Context-aware travel phrases, emergency & allergy communication, browser pronunciation, offline language packs, and Show-to-Local mode."
        actions={
          <Button as={Link} to="/modules/smart-phrasebook/emergency" variant="danger" size="sm">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Emergency Mode
          </Button>
        }
      />

      {state.apiNotice && (
        <Alert variant="warning" title="Connection status">
          {state.apiNotice}
        </Alert>
      )}

      {state.speechNotice && (
        <Alert variant="info" title="Pronunciation">
          {state.speechNotice}
        </Alert>
      )}

      {/* Provider-independent Multilingual Translation Workspace */}
      <TranslationWorkspaceCard defaultTargetLang={state.selectedLanguage || 'hi'} />

      {/* Context-Aware Suggestions */}
      <section aria-labelledby="context-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            <h2 id="context-heading" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Context-Aware Suggestions
            </h2>
          </div>
          <Link
            to="/modules/smart-phrasebook/search"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900 dark:text-brand-400"
          >
            Search all phrases
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {TRAVEL_CONTEXTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setContext(item.id)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer sm:text-sm',
                context === item.id
                  ? 'border-brand-600 bg-brand-700 text-white dark:border-brand-400 dark:bg-brand-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <PhraseSkeletonGrid count={4} />
        ) : loadError ? (
          <ErrorState
            title="Could not load context suggestions"
            description={`${loadError} Download an offline language pack or connect the FastAPI + Supabase backend.`}
            onRetry={triggerReload}
            action={
              <Button as={Link} to="/modules/smart-phrasebook/offline" variant="secondary">
                Offline packs
              </Button>
            }
          />
        ) : contextPhrases.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No phrases found for this travel context"
            description="Try selecting another travel context above or searching all phrases."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {contextPhrases.map((phrase) => (
              <PhraseItemCard
                key={phrase.id}
                phrase={phrase}
                languageCode={state.selectedLanguage}
                isFavorite={state.favoriteKeys.has(`${phrase.id}:${state.selectedLanguage}`)}
                isSpeaking={state.speakingId === phrase.id}
                collections={state.collections}
                onSpeak={state.speak}
                onShowLocal={(p) => state.openShowLocal(p, context)}
                onToggleFavorite={state.toggleFavorite}
                onAddToCollection={state.addToCollection}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recently Used Phrases */}
      <section aria-labelledby="recent-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <h2 id="recent-heading" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Recently Used Phrases
          </h2>
        </div>

        {recentItems.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-sm text-slate-500 dark:text-slate-400">
              Phrases you open in Show-to-Local mode will appear here for quick access.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {recentItems.map((item) => (
              <PhraseItemCard
                key={item.key}
                phrase={item.phrase}
                languageCode={item.language_code}
                isFavorite={state.favoriteKeys.has(`${item.phrase_id}:${item.language_code}`)}
                isSpeaking={state.speakingId === item.phrase_id}
                collections={state.collections}
                onSpeak={state.speak}
                onShowLocal={(p) => state.openShowLocal(p, item.context)}
                onToggleFavorite={state.toggleFavorite}
                onAddToCollection={state.addToCollection}
              />
            ))}
          </div>
        )}
      </section>

      <ShowLocalModal
        phrase={state.showLocalPhrase}
        isSpeaking={Boolean(state.showLocalPhrase && state.speakingId === state.showLocalPhrase.id)}
        onSpeak={state.speak}
        onClose={() => state.setShowLocalPhrase(null)}
      />
    </PhrasebookShell>
  );
}
