import { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Maximize2,
  Pencil,
  ShieldAlert,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { Card, CardContent } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { cn } from '../../../utils/cn';

const FORMALITY_LABEL = {
  casual: 'Casual',
  neutral: 'Neutral',
  polite: 'Polite',
};

export function PhraseCard({
  phrase,
  isSpeaking,
  isBookmarkPending,
  onSpeak,
  onBookmarkToggle,
  onShowLocal,
  onEdit,
  onDelete,
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(phrase.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Card
      className={cn(
        'flex flex-col transition-shadow duration-150 hover:shadow-(--shadow-elevated)',
        phrase.isEmergency && 'border-rose-200 dark:border-rose-900/70'
      )}
    >
      <CardContent className="flex flex-1 flex-col pt-5 pb-5">
        {/* Top Metadata Row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="brand">{phrase.languageName}</Badge>
            <Badge variant="neutral">{phrase.categoryName}</Badge>
            <Badge variant="neutral">{FORMALITY_LABEL[phrase.formality] || 'Polite'}</Badge>
            {phrase.isEmergency && (
              <Badge variant="danger">
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                Urgent
              </Badge>
            )}
            {phrase.isCustom && <Badge variant="success">Custom</Badge>}
          </div>

          <button
            type="button"
            disabled={isBookmarkPending}
            onClick={() => onBookmarkToggle(phrase)}
            aria-label={phrase.isBookmarked ? 'Remove bookmark' : 'Bookmark phrase'}
            aria-pressed={phrase.isBookmarked}
            title={phrase.isBookmarked ? 'Saved' : 'Save phrase'}
            className={cn(
              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-50',
              phrase.isBookmarked
                ? 'bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-400'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            )}
          >
            <Bookmark
              className="h-4 w-4"
              fill={phrase.isBookmarked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* English & Translated Phrase */}
        <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400">
          {phrase.englishText}
        </p>

        <p
          dir={phrase.direction || 'ltr'}
          className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100"
        >
          {phrase.translatedText}
        </p>

        {phrase.pronunciation && (
          <p className="mt-1.5 text-sm font-medium text-brand-700 dark:text-brand-400">
            /{phrase.pronunciation}/
          </p>
        )}

        {phrase.usageNote && (
          <p className="mt-3 flex-1 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
            {phrase.usageNote}
          </p>
        )}

        {!phrase.usageNote && <div className="flex-1" />}

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSpeak(phrase)}
              aria-label={isSpeaking ? 'Stop audio' : `Pronounce ${phrase.englishText}`}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer',
                isSpeaking
                  ? 'border-brand-600 bg-brand-50 text-brand-800 dark:border-brand-400 dark:bg-brand-950/70 dark:text-brand-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              )}
            >
              {isSpeaking ? (
                <>
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  Stop
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Speak
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onShowLocal(phrase)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 text-xs font-medium text-brand-800 transition-colors hover:bg-brand-100 cursor-pointer dark:border-brand-800/80 dark:bg-brand-950/60 dark:text-brand-200 dark:hover:bg-brand-900/60"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Show local
            </button>
          </div>

          {phrase.isCustom && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(phrase)}
                aria-label={`Edit ${phrase.englishText}`}
                title="Edit custom phrase"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(phrase)}
                aria-label={`Delete ${phrase.englishText}`}
                title="Delete custom phrase"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
