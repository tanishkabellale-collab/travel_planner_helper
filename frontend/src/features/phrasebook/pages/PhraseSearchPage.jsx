import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Select } from '../../../components/ui/Select';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { PhraseItemCard } from '../components/PhraseItemCard';
import { PhraseSkeletonGrid } from '../components/PhraseSkeletonGrid';
import { ShowLocalModal } from '../components/ShowLocalModal';
import { PHRASE_CATEGORIES, SEARCH_SUGGESTIONS } from '../constants';
import { searchPhrases } from '../api';
import { usePhrasebookState } from '../hooks/usePhrasebookState';

export function PhraseSearchPage() {
  const state = usePhrasebookState();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const triggerReload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoadError('');
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setLoadError('');
      try {
        const res = await searchPhrases(
          trimmed,
          { language: state.selectedLanguage, category: category || undefined },
          controller.signal
        );
        setResults(res.phrases || []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        const offline = await state.getOfflinePhrasesFallback();
        if (offline.length > 0) {
          const needle = trimmed.toLowerCase();
          setResults(
            offline.filter(
              (p) =>
                (!category || p.category === category) &&
                (p.english_text.toLowerCase().includes(needle) ||
                  (p.translation?.translated_text || '').toLowerCase().includes(needle) ||
                  (p.translation?.transliteration || '').toLowerCase().includes(needle))
            )
          );
        } else {
          setResults([]);
          setLoadError(err.message || 'Search request failed.');
        }
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, category, state.selectedLanguage, reloadKey, state.getOfflinePhrasesFallback]);

  return (
    <PhrasebookShell
      selectedLanguage={state.selectedLanguage}
      onLanguageChange={state.setSelectedLanguage}
      languages={state.languages}
    >
      <PageHeader
        badge={<Badge variant="brand">Search</Badge>}
        title="Search Phrases"
        description="Find phrases by keyword and category across online API or downloaded offline packs."
      />

      <div className="grid gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search phrases (e.g., allergy, passport, meter, doctor)…"
            aria-label="Search phrases"
            className="block h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
        <div className="sm:col-span-4">
          <Select aria-label="Category filter" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {PHRASE_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">Suggestions:</span>
        {SEARCH_SUGGESTIONS.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => setQuery(term)}
            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            {term}
          </button>
        ))}
      </div>

      {!query.trim() ? (
        <EmptyState
          icon={Search}
          title="Type a keyword to search"
          description="Try one of the suggested keywords above to find relevant phrases."
        />
      ) : loading ? (
        <PhraseSkeletonGrid count={4} />
      ) : loadError ? (
        <ErrorState
          title="Search failed"
          description={loadError}
          onRetry={triggerReload}
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching phrases"
          description="Try a different keyword or clear the category filter."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((phrase) => (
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
