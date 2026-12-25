import { useCallback, useEffect, useState } from 'react';
import { Grid } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { PhraseItemCard } from '../components/PhraseItemCard';
import { PhraseSkeletonGrid } from '../components/PhraseSkeletonGrid';
import { ShowLocalModal } from '../components/ShowLocalModal';
import { PHRASE_CATEGORIES } from '../constants';
import { fetchPhrases } from '../api';
import { usePhrasebookState } from '../hooks/usePhrasebookState';
import { cn } from '../../../utils/cn';

export function PhraseCategoriesPage() {
  const state = usePhrasebookState();
  const [selectedCategory, setSelectedCategory] = useState('greetings');
  const [allergyOnly, setAllergyOnly] = useState(false);
  const [phrases, setPhrases] = useState([]);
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
          {
            language: state.selectedLanguage,
            category: selectedCategory,
            allergy_only: allergyOnly,
            page_size: 50,
          },
          controller.signal
        );
        setPhrases(res.phrases || []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        const offline = await state.getOfflinePhrasesFallback();
        if (offline.length > 0) {
          setPhrases(
            offline.filter(
              (p) =>
                p.category === selectedCategory &&
                (!allergyOnly || p.is_allergy_related)
            )
          );
        } else {
          setPhrases([]);
          setLoadError(err.message || 'Unable to load category phrases.');
        }
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [
    state.selectedLanguage,
    selectedCategory,
    allergyOnly,
    reloadKey,
    state.getOfflinePhrasesFallback,
  ]);

  return (
    <PhrasebookShell
      selectedLanguage={state.selectedLanguage}
      onLanguageChange={state.setSelectedLanguage}
      languages={state.languages}
    >
      <PageHeader
        badge={<Badge variant="brand">9 Categories</Badge>}
        title="Phrase Categories"
        description="Browse phrases organized by real travel situations, including dedicated food allergy and medical communication."
      />

      <div className="flex flex-wrap gap-2">
        {PHRASE_CATEGORIES.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={cn(
              'rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm',
              selectedCategory === cat.slug
                ? 'border-brand-600 bg-brand-700 text-white dark:border-brand-400 dark:bg-brand-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            )}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-pressed={allergyOnly}
          onClick={() => setAllergyOnly((v) => !v)}
          className={cn(
            'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
            allergyOnly
              ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-200'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          )}
        >
          Allergy & Dietary Only
        </button>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {phrases.length} phrase{phrases.length === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <PhraseSkeletonGrid count={4} />
      ) : loadError ? (
        <ErrorState
          title="Could not load category phrases"
          description={loadError}
          onRetry={triggerReload}
        />
      ) : phrases.length === 0 ? (
        <EmptyState
          icon={Grid}
          title="No phrases in this category"
          description="Try turning off the allergy filter or selecting another category."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {phrases.map((phrase) => (
            <PhraseItemCard
              key={phrase.id}
              phrase={phrase}
              languageCode={state.selectedLanguage}
              isFavorite={state.favoriteKeys.has(`${phrase.id}:${state.selectedLanguage}`)}
              isSpeaking={state.speakingId === phrase.id}
              collections={state.collections}
              onSpeak={state.speak}
              onShowLocal={state.openShowLocal}
              onToggleFavorite={state.toggleFavorite}
              onAddToCollection={state.addToCollection}
            />
          ))}
        </div>
      )}

      <ShowLocalModal
        phrase={state.showLocalPhrase}
        isSpeaking={Boolean(state.showLocalPhrase && state.speakingId === state.showLocalPhrase.id)}
        onSpeak={state.speak}
        onClose={() => state.setShowLocalPhrase(null)}
      />
    </PhrasebookShell>
  );
}
