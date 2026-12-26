import { useEffect, useState } from 'react';
import { Check, Copy, ShieldAlert, Square, Volume2, X } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { getReviewBadgeMeta } from '../constants';

export function ShowLocalModal({ phrase, isSpeaking, onSpeak, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!phrase) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phrase, onClose]);

  if (!phrase) return null;

  const translation = phrase.translation || phrase.translations?.[0] || null;
  const translatedText = translation?.translated_text || phrase.english_text;
  const transliteration = translation?.transliteration || '';
  const reviewMeta = getReviewBadgeMeta(translation);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Show phrase to a local"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-10 dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Show Local card"
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-wrap items-center gap-2 pr-12">
          <Badge variant="neutral" className="capitalize">
            {phrase.category}
          </Badge>
          <Badge variant={reviewMeta.variant}>{reviewMeta.label}</Badge>
          {phrase.severity === 'critical' && (
            <Badge variant="danger">
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              Critical
            </Badge>
          )}
        </div>

        <div className="my-10 text-center">
          <p className="text-3xl font-bold leading-snug tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            {translatedText}
          </p>

          {transliteration && (
            <p className="mt-5 text-lg font-medium text-brand-700 sm:text-xl dark:text-brand-300">
              {transliteration}
            </p>
          )}

          <p className="mt-6 text-sm text-slate-600 sm:text-base dark:text-slate-300">
            English: <span className="font-semibold text-slate-900 dark:text-white">{phrase.english_text}</span>
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          {onSpeak && translation && (
            <Button onClick={() => onSpeak(phrase, translation)}>
              {isSpeaking ? (
                <>
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                  Stop audio
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Speak aloud
                </>
              )}
            </Button>
          )}
          <Button variant="secondary" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                Copied text
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy phrase
              </>
            )}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
