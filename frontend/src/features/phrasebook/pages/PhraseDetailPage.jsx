import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Maximize2, ShieldAlert, Volume2 } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Alert } from '../../../components/ui/Alert';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Spinner } from '../../../components/ui/Spinner';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { ShowLocalModal } from '../components/ShowLocalModal';
import { getReviewBadgeMeta } from '../constants';
import { fetchPhraseById } from '../api';
import { usePhrasebookState } from '../hooks/usePhrasebookState';

export function PhraseDetailPage() {
  const { phraseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const state = usePhrasebookState();
  const lang = searchParams.get('language') || state.selectedLanguage;

  function handleLanguageSwitch(nextCode) {
    state.setSelectedLanguage(nextCode);
    setSearchParams({ language: nextCode }, { replace: true });
  }

  const [phrase, setPhrase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await fetchPhraseById(phraseId, lang, controller.signal);
        setPhrase(res);
      } catch (err) {
        if (err.name === 'AbortError') return;
        const offline = await state.getOfflinePhrasesFallback();
        const found = offline.find((p) => p.id === phraseId);
        if (found) setPhrase(found);
        else setError(err.message || 'Phrase not found.');
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [phraseId, lang, state.getOfflinePhrasesFallback]);

  const translation = phrase?.translation || phrase?.translations?.[0] || null;
  const reviewMeta = getReviewBadgeMeta(translation);

  return (
    <PhrasebookShell
      selectedLanguage={lang}
      onLanguageChange={handleLanguageSwitch}
      languages={state.languages}
    >
      <PageHeader
        badge={<Badge variant="brand">Phrase Detail</Badge>}
        title={phrase?.english_text || 'Phrase Details'}
        actions={
          <Button as={Link} to="/modules/smart-phrasebook" variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Phrasebook
          </Button>
        }
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner label="Loading phrase details…" />
        </div>
      ) : error || !phrase ? (
        <ErrorState title="Unable to load phrase" description={error || 'Phrase not found.'} />
      ) : (
        <div className="space-y-6">
          {(phrase.severity === 'critical' || phrase.is_allergy_related) &&
            translation?.review_status !== 'reviewed' && (
              <Alert variant="warning" title="Critical / Medical Translation Notice">
                This translation has status <strong>{translation?.review_status || 'unverified'}</strong> and has not been marked as human-reviewed. Do not rely solely on unreviewed translations in life-critical medical or allergy situations.
              </Alert>
            )}

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral" className="capitalize">{phrase.category}</Badge>
                <Badge variant={reviewMeta.variant}>{reviewMeta.label}</Badge>
                {phrase.severity === 'critical' && (
                  <Badge variant="danger">
                    <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                    Critical
                  </Badge>
                )}
              </div>
              <CardTitle className="mt-3 text-2xl sm:text-3xl">
                {translation?.translated_text || 'Translation unavailable'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {translation?.transliteration && (
                <p className="text-base font-medium text-brand-700 dark:text-brand-400">
                  Transliteration: /{translation.transliteration}/
                </p>
              )}

              {translation?.usage_note && (
                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {translation.usage_note}
                </p>
              )}

              <div className="grid gap-3 rounded-xl border border-slate-200 p-4 text-xs sm:grid-cols-3 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Translation source</span>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                    {translation?.translation_source || 'unknown'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Review status</span>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                    {translation?.review_status || 'unverified'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Last reviewed</span>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                    {translation?.last_reviewed_at
                      ? new Date(translation.last_reviewed_at).toLocaleDateString()
                      : 'Not yet reviewed'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {translation && (
                  <>
                    <Button onClick={() => state.speak(phrase, translation)}>
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      Speak aloud
                    </Button>
                    <Button variant="secondary" onClick={() => state.openShowLocal(phrase)}>
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                      Show-to-Local mode
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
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
