import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  FolderPlus,
  Maximize2,
  ShieldAlert,
  Square,
  Volume2,
} from 'lucide-react';
import { Card, CardContent } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { getReviewBadgeMeta } from '../constants';
import { cn } from '../../../utils/cn';

export function PhraseItemCard({
  phrase,
  languageCode,
  isFavorite = false,
  isSpeaking = false,
  collections = [],
  onSpeak,
  onCopy,
  onShowLocal,
  onToggleFavorite,
  onAddToCollection,
}) {
  const [copied, setCopied] = useState(false);
  const [collectionMenuOpen, setCollectionMenuOpen] = useState(false);
  const [addedCollectionName, setAddedCollectionName] = useState('');
  const menuRef = useRef(null);

  useEffect(() => {
    if (!collectionMenuOpen) return undefined;
    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setCollectionMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [collectionMenuOpen]);

  const translation = phrase.translation || phrase.translations?.[0] || null;
  const reviewMeta = getReviewBadgeMeta(translation);
  const isCriticalUnverified =
    (phrase.severity === 'critical' || phrase.is_allergy_related) &&
    translation?.review_status !== 'reviewed';

  async function handleCopy() {
    const text = translation?.translated_text || phrase.english_text;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      if (onCopy) onCopy(phrase);
    } catch {
      setCopied(false);
    }
  }

  async function handleSelectCollection(col) {
    if (!onAddToCollection) return;
    await onAddToCollection(col.id, phrase);
    setCollectionMenuOpen(false);
    setAddedCollectionName(col.name);
    setTimeout(() => setAddedCollectionName(''), 2000);
  }

  return (
    <Card
      className={cn(
        'flex flex-col transition-shadow duration-150 hover:shadow-(--shadow-elevated)',
        phrase.severity === 'critical' && 'border-rose-200 dark:border-rose-900/70'
      )}
    >
      <CardContent className="flex flex-1 flex-col pt-5 pb-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="neutral" className="capitalize">
              {phrase.category}
            </Badge>
            <Badge variant={reviewMeta.variant}>{reviewMeta.label}</Badge>
            {phrase.is_allergy_related && <Badge variant="danger">Allergy / Medical</Badge>}
            {phrase.emergency_type && (
              <Badge variant="danger">
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                Emergency
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1">
            {onAddToCollection && (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setCollectionMenuOpen((open) => !open)}
                  aria-label="Add phrase to collection"
                  aria-expanded={collectionMenuOpen}
                  title="Add to collection"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <FolderPlus className="h-4 w-4" aria-hidden="true" />
                </button>
                {collectionMenuOpen && (
                  <div className="absolute right-0 z-20 mt-1 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                    <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Add to collection
                    </p>
                    {collections.length === 0 ? (
                      <Link
                        to="/modules/smart-phrasebook/collections"
                        onClick={() => setCollectionMenuOpen(false)}
                        className="block rounded-lg px-2 py-1.5 text-xs font-medium text-brand-700 hover:bg-slate-100 dark:text-brand-400 dark:hover:bg-slate-800"
                      >
                        No collections yet — Create one →
                      </Link>
                    ) : (
                      collections.map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => handleSelectCollection(col)}
                          className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          {col.name}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(phrase)}
                aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                aria-pressed={isFavorite}
                className={cn(
                  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer',
                  isFavorite
                    ? 'bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-400'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                )}
              >
                <Bookmark
                  className="h-4 w-4"
                  fill={isFavorite ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-400">
          {phrase.english_text}
        </p>

        <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
          {translation?.translated_text || 'Translation unavailable for this language'}
        </p>

        {translation?.transliteration && (
          <p className="mt-1 text-sm font-medium text-brand-700 dark:text-brand-400">
            /{translation.transliteration}/
          </p>
        )}

        {isCriticalUnverified && (
          <p className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
            Not yet human-reviewed for medical reliability. Confirm with a qualified interpreter when possible.
          </p>
        )}

        {addedCollectionName && (
          <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Added to &ldquo;{addedCollectionName}&rdquo;
          </p>
        )}

        <div className="flex-1" />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {onSpeak && translation && (
              <button
                type="button"
                onClick={() => onSpeak(phrase, translation)}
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
            )}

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

            {onShowLocal && translation && (
              <button
                type="button"
                onClick={() => onShowLocal(phrase)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 text-xs font-medium text-brand-800 transition-colors hover:bg-brand-100 cursor-pointer dark:border-brand-800/80 dark:bg-brand-950/60 dark:text-brand-200 dark:hover:bg-brand-900/60"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                Show local
              </button>
            )}
          </div>

          <Link
            to={`/modules/smart-phrasebook/phrases/${phrase.id}?language=${languageCode || translation?.language_code || 'ja'}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-700 dark:text-slate-400 dark:hover:text-brand-400"
          >
            Details
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
