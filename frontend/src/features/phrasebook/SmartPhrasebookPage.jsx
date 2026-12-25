import { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  Languages,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Card, CardContent } from '../../components/ui/Card';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { LanguageStrip } from './components/LanguageStrip';
import { PhraseCard } from './components/PhraseCard';
import { ShowLocalModal } from './components/ShowLocalModal';
import { PhraseFormModal } from './components/PhraseFormModal';
import { useSpeech } from './hooks/useSpeech';
import {
  createPhrase,
  deletePhrase,
  fetchPhrasebookMeta,
  fetchPhrases,
  togglePhraseBookmark,
  updatePhrase,
} from './api';
import { cn } from '../../utils/cn';

const DEFAULT_FILTERS = {
  language: '',
  category: '',
  formality: '',
  search: '',
  emergencyOnly: false,
  bookmarkedOnly: false,
  customOnly: false,
};

export function SmartPhrasebookPage() {
  const [meta, setMeta] = useState({ languages: [], categories: [], summary: null });
  const [phrases, setPhrases] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadingPhrases, setLoadingPhrases] = useState(true);
  const [error, setError] = useState(null);

  const [toast, setToast] = useState(null);
  const [pendingBookmarkIds, setPendingBookmarkIds] = useState(() => new Set());
  const [showLocalPhrase, setShowLocalPhrase] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPhrase, setEditingPhrase] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formServerError, setFormServerError] = useState('');

  const { speakingId, speechNotice, setSpeechNotice, speak, stop } = useSpeech();

  const activeFilters = { ...filters, search: debouncedSearch };
  const hasActiveFilters = Boolean(
    filters.language ||
      filters.category ||
      filters.formality ||
      filters.search.trim() ||
      filters.emergencyOnly ||
      filters.bookmarkedOnly ||
      filters.customOnly
  );

  // Debounce search input to reduce redundant API calls while typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 200);
    return () => clearTimeout(timer);
  }, [filters.search]);

  // Auto-dismiss transient success/info banners.
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadMeta = useCallback(async (signal) => {
    setLoadingMeta(true);
    try {
      const data = await fetchPhrasebookMeta(signal);
      setMeta(data);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Unable to reach the Phrasebook API.');
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  const loadPhrases = useCallback(async (queryFilters, signal) => {
    setLoadingPhrases(true);
    setError(null);
    try {
      const data = await fetchPhrases(queryFilters, signal);
      setPhrases(data.phrases || []);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Unable to load phrases from the server.');
    } finally {
      setLoadingPhrases(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadMeta(controller.signal);
    return () => controller.abort();
  }, [loadMeta]);

  useEffect(() => {
    const controller = new AbortController();
    loadPhrases(
      {
        language: filters.language,
        category: filters.category,
        formality: filters.formality,
        search: debouncedSearch,
        emergencyOnly: filters.emergencyOnly,
        bookmarkedOnly: filters.bookmarkedOnly,
        customOnly: filters.customOnly,
      },
      controller.signal
    );
    return () => controller.abort();
  }, [
    filters.language,
    filters.category,
    filters.formality,
    debouncedSearch,
    filters.emergencyOnly,
    filters.bookmarkedOnly,
    filters.customOnly,
    loadPhrases,
  ]);

  function refreshAll() {
    loadMeta();
    loadPhrases(activeFilters);
  }

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function resetFilters() {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
  }

  async function handleBookmarkToggle(phrase) {
    const nextValue = !phrase.isBookmarked;
    setPendingBookmarkIds((prev) => {
      const next = new Set(prev);
      next.add(phrase.id);
      return next;
    });

    try {
      const { phrase: updated } = await togglePhraseBookmark(phrase.id, nextValue);
      setPhrases((prev) => {
        const mapped = prev.map((item) => (item.id === updated.id ? updated : item));
        return filters.bookmarkedOnly && !updated.isBookmarked
          ? mapped.filter((item) => item.id !== updated.id)
          : mapped;
      });
      if (showLocalPhrase?.id === updated.id) {
        setShowLocalPhrase(updated);
      }
      loadMeta();
      setToast({
        variant: 'success',
        message: nextValue ? 'Saved to bookmarks.' : 'Removed from bookmarks.',
      });
    } catch (err) {
      setToast({
        variant: 'error',
        message: err.message || 'Could not update bookmark.',
      });
    } finally {
      setPendingBookmarkIds((prev) => {
        const next = new Set(prev);
        next.delete(phrase.id);
        return next;
      });
    }
  }

  function openCreateModal() {
    setEditingPhrase(null);
    setFormServerError('');
    setFormOpen(true);
  }

  function openEditModal(phrase) {
    setEditingPhrase(phrase);
    setFormServerError('');
    setFormOpen(true);
  }

  async function handleFormSubmit(payload) {
    setFormSubmitting(true);
    setFormServerError('');
    try {
      if (editingPhrase) {
        await updatePhrase(editingPhrase.id, payload);
        setToast({ variant: 'success', message: 'Custom phrase updated.' });
      } else {
        await createPhrase(payload);
        setToast({ variant: 'success', message: 'Custom phrase saved to database.' });
      }
      setFormOpen(false);
      setEditingPhrase(null);
      refreshAll();
    } catch (err) {
      setFormServerError(err.message || 'Failed to save phrase.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleDelete(phrase) {
    const confirmed = window.confirm(
      `Delete your custom phrase "${phrase.englishText}"? This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      await deletePhrase(phrase.id);
      if (speakingId === phrase.id) stop();
      if (showLocalPhrase?.id === phrase.id) setShowLocalPhrase(null);
      setToast({ variant: 'success', message: 'Custom phrase deleted.' });
      refreshAll();
    } catch (err) {
      setToast({ variant: 'error', message: err.message || 'Could not delete phrase.' });
    }
  }

  const summary = meta.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">Feature 9 · Communication</Badge>
            <Badge variant="warning">UI ready · Awaiting backend API</Badge>
          </div>
        }
        title="Smart Travel Phrasebook"
        description="Search situational phrases by language and category, listen with device pronunciation, display full-screen Show Local cards, bookmark essentials, and save your own custom phrases."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={refreshAll}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh
            </Button>
            <Button size="sm" onClick={openCreateModal} disabled={meta.languages.length === 0}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add phrase
            </Button>
          </>
        }
      />

      {toast && (
        <Alert variant={toast.variant} className="py-3">
          <div className="flex items-center justify-between gap-3">
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss message"
              className="rounded p-0.5 hover:bg-black/5 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </Alert>
      )}

      {speechNotice && (
        <Alert variant="warning" title="Pronunciation notice">
          <div className="flex items-start justify-between gap-3">
            <span>{speechNotice}</span>
            <button
              type="button"
              onClick={() => setSpeechNotice('')}
              aria-label="Dismiss pronunciation notice"
              className="rounded p-0.5 hover:bg-black/5 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </Alert>
      )}

      {/* Summary Stats */}
      {summary && (
        <section aria-label="Phrasebook statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Phrases
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {summary.totalPhrases}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Languages
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {summary.languageCount}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Emergency Ready
              </p>
              <p className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">
                {summary.emergencyPhrases}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Bookmarked / Custom
              </p>
              <p className="mt-1 text-2xl font-bold text-brand-700 dark:text-brand-400">
                {summary.bookmarkedPhrases} / {summary.customPhrases}
              </p>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Language Tabs */}
      {meta.languages.length > 0 && (
        <LanguageStrip
          languages={meta.languages}
          selectedCode={filters.language}
          onSelect={(code) => updateFilter('language', code)}
        />
      )}

      {/* Search & Filter Controls */}
      <Card>
        <CardContent className="space-y-4 pt-5 pb-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <label htmlFor="phrase-search" className="sr-only">
                Search phrases
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="phrase-search"
                type="search"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="Search English, native script, pronunciation, or tip…"
                className="block h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-brand-700 focus:ring-2 focus:ring-brand-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-400"
              />
            </div>

            <div className="md:col-span-3">
              <Select
                aria-label="Filter by category"
                value={filters.category}
                onChange={(e) => updateFilter('category', e.target.value)}
              >
                <option value="">All categories</option>
                {meta.categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-3">
              <Select
                aria-label="Filter by formality"
                value={filters.formality}
                onChange={(e) => updateFilter('formality', e.target.value)}
              >
                <option value="">Any formality</option>
                <option value="polite">Polite</option>
                <option value="neutral">Neutral</option>
                <option value="casual">Casual</option>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={filters.emergencyOnly}
                onClick={() => updateFilter('emergencyOnly', !filters.emergencyOnly)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer',
                  filters.emergencyOnly
                    ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                )}
              >
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Emergency only
              </button>

              <button
                type="button"
                aria-pressed={filters.bookmarkedOnly}
                onClick={() => updateFilter('bookmarkedOnly', !filters.bookmarkedOnly)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer',
                  filters.bookmarkedOnly
                    ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                )}
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                Bookmarked
              </button>

              <button
                type="button"
                aria-pressed={filters.customOnly}
                onClick={() => updateFilter('customOnly', !filters.customOnly)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer',
                  filters.customOnly
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                )}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                My custom phrases
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>
                {loadingPhrases ? 'Updating…' : `${phrases.length} phrase${phrases.length === 1 ? '' : 's'}`}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-medium text-brand-700 hover:text-brand-900 cursor-pointer dark:text-brand-400 dark:hover:text-brand-300"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Area: Error / Loading / Empty / Grid */}
      {error ? (
        <ErrorState
          title="Phrasebook backend not connected yet"
          description={`${error} Configure VITE_API_BASE_URL once the Python backend and Supabase database are finalized.`}
          onRetry={refreshAll}
        />
      ) : loadingMeta && loadingPhrases ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" label="Loading phrasebook…" />
        </div>
      ) : phrases.length === 0 ? (
        <EmptyState
          icon={Languages}
          title="No matching phrases found"
          description={
            hasActiveFilters
              ? 'Try clearing a filter or searching with fewer words — or save a custom phrase for this situation.'
              : 'Your phrasebook is empty. Add your first custom phrase to get started.'
          }
          action={
            <>
              {hasActiveFilters && (
                <Button variant="secondary" onClick={resetFilters}>
                  Clear filters
                </Button>
              )}
              <Button onClick={openCreateModal} disabled={meta.languages.length === 0}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add custom phrase
              </Button>
            </>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {phrases.map((phrase) => (
            <PhraseCard
              key={phrase.id}
              phrase={phrase}
              isSpeaking={speakingId === phrase.id}
              isBookmarkPending={pendingBookmarkIds.has(phrase.id)}
              onSpeak={speak}
              onBookmarkToggle={handleBookmarkToggle}
              onShowLocal={setShowLocalPhrase}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Fullscreen Show Local Modal */}
      <ShowLocalModal
        phrase={showLocalPhrase}
        isSpeaking={Boolean(showLocalPhrase && speakingId === showLocalPhrase.id)}
        onSpeak={speak}
        onClose={() => setShowLocalPhrase(null)}
      />

      {/* Create / Edit Custom Phrase Modal */}
      <PhraseFormModal
        isOpen={formOpen}
        initialPhrase={editingPhrase}
        languages={meta.languages}
        categories={meta.categories}
        defaultLanguage={filters.language}
        isSubmitting={formSubmitting}
        serverError={formServerError}
        onClose={() => {
          setFormOpen(false);
          setEditingPhrase(null);
        }}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
}
