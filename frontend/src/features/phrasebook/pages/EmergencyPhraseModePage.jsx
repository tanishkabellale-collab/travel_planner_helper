import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PhoneCall, ShieldAlert } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Alert } from '../../../components/ui/Alert';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { PhraseItemCard } from '../components/PhraseItemCard';
import { PhraseSkeletonGrid } from '../components/PhraseSkeletonGrid';
import { ShowLocalModal } from '../components/ShowLocalModal';
import { EMERGENCY_TYPES } from '../constants';
import { fetchPhrases } from '../api';
import { usePhrasebookState } from '../hooks/usePhrasebookState';
import { cn } from '../../../utils/cn';

export function EmergencyPhraseModePage() {
  const state = usePhrasebookState();
  const [emergencyType, setEmergencyType] = useState('medical');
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
            emergency_type: emergencyType,
            page_size: 20,
          },
          controller.signal
        );
        setPhrases(res.phrases || []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        const offline = await state.getOfflinePhrasesFallback();
        if (offline.length > 0) {
          setPhrases(offline.filter((p) => p.emergency_type === emergencyType));
        } else {
          setPhrases([]);
          setLoadError(err.message || 'Unable to load emergency phrases.');
        }
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [state.selectedLanguage, emergencyType, reloadKey, state.getOfflinePhrasesFallback]);

  return (
    <PhrasebookShell
      selectedLanguage={state.selectedLanguage}
      onLanguageChange={state.setSelectedLanguage}
      languages={state.languages}
    >
      <PageHeader
        badge={
          <Badge variant="danger">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            Emergency Phrase Mode
          </Badge>
        }
        title="Emergency & Critical Assistance"
        description="Immediate phrases for medical assistance, accidents, lost passports, police help, lost belongings, and emergency accommodation."
        actions={
          <Button as={Link} to="/modules/travel-help-desk" variant="danger" size="sm">
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Open Help Now / SOS
          </Button>
        }
      />

      <Alert variant="warning" title="Verification notice">
        Review status is shown on every phrase card. Unverified starter phrases should be confirmed with local authorities or medical interpreters whenever possible.
      </Alert>

      <div className="flex flex-wrap gap-2">
        {EMERGENCY_TYPES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setEmergencyType(item.id)}
            className={cn(
              'rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm',
              emergencyType === item.id
                ? 'border-rose-600 bg-rose-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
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
          title="Could not load emergency phrases"
          description={loadError}
          onRetry={triggerReload}
        />
      ) : phrases.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No emergency phrases found"
          description="Try another emergency category above."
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
              onShowLocal={(p) => state.openShowLocal(p, 'emergency')}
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
