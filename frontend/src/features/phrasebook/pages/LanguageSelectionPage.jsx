import { useCallback, useEffect, useState } from 'react';
import { Check, Globe2, Search } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Spinner } from '../../../components/ui/Spinner';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { fetchLanguages } from '../api';
import { usePhrasebookState } from '../hooks/usePhrasebookState';
import { cn } from '../../../utils/cn';

export function LanguageSelectionPage() {
  const state = usePhrasebookState();
  const [destination, setDestination] = useState('');
  const [filtered, setFiltered] = useState([]);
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
        const res = await fetchLanguages(destination, controller.signal);
        setFiltered(res.languages || []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (state.languages.length > 0) {
          const needle = destination.trim().toLowerCase();
          setFiltered(
            state.languages.filter(
              (l) =>
                !needle ||
                l.name.toLowerCase().includes(needle) ||
                (l.popular_destinations || []).some((d) => d.toLowerCase().includes(needle))
            )
          );
        } else {
          setFiltered([]);
          setLoadError(err.message || 'Unable to load destination languages.');
        }
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [destination, state.languages, reloadKey]);

  return (
    <PhrasebookShell
      selectedLanguage={state.selectedLanguage}
      onLanguageChange={state.setSelectedLanguage}
      languages={state.languages}
    >
      <PageHeader
        badge={<Badge variant="brand">Destination Languages</Badge>}
        title="Select Destination Language"
        description="Search by country or city (for example: Tokyo, Madrid, Paris, Delhi) to switch your active phrasebook language."
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="Search destination or language…"
          aria-label="Search destination or language"
          className="block h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner label="Loading languages…" />
        </div>
      ) : loadError ? (
        <ErrorState
          title="Could not load destination languages"
          description={loadError}
          onRetry={triggerReload}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Globe2}
          title="No matching destination languages"
          description="Try searching another city or country, or clear your search."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((lang) => {
            const isSelected = state.selectedLanguage === lang.code;
            return (
              <Card
                key={lang.code}
                className={cn(
                  'transition-all',
                  isSelected && 'border-brand-600 ring-2 ring-brand-500/20 dark:border-brand-400'
                )}
              >
                <CardContent className="pt-5 pb-5">
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => state.setSelectedLanguage(lang.code)}
                    className="w-full space-y-3 text-left cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {lang.name}
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {lang.native_name}
                        </p>
                      </div>
                      {isSelected && (
                        <Badge variant="success">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Active
                        </Badge>
                      )}
                    </div>

                    {lang.region_note && (
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {lang.region_note}
                      </p>
                    )}

                    {(lang.popular_destinations || []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {lang.popular_destinations.slice(0, 5).map((dest) => (
                          <Badge key={dest} variant="neutral">
                            {dest}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </PhrasebookShell>
  );
}
