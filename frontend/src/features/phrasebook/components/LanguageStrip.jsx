import { Globe2 } from 'lucide-react';
import { cn } from '../../../utils/cn';

export function LanguageStrip({ languages, selectedCode, onSelect }) {
  const activeLanguage = languages.find((lang) => lang.code === selectedCode) || null;

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Filter phrases by language"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!selectedCode}
          onClick={() => onSelect('')}
          className={cn(
            'inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer',
            !selectedCode
              ? 'border-brand-600 bg-brand-700 text-white dark:border-brand-400 dark:bg-brand-600'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
          )}
        >
          <Globe2 className="h-4 w-4" aria-hidden="true" />
          <span>All languages</span>
        </button>

        {languages.map((lang) => {
          const isSelected = selectedCode === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelect(lang.code)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer',
                isSelected
                  ? 'border-brand-600 bg-brand-700 text-white dark:border-brand-400 dark:bg-brand-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              )}
            >
              <span>{lang.name}</span>
              <span
                className={cn(
                  'text-xs',
                  isSelected ? 'text-brand-100' : 'text-slate-500 dark:text-slate-400'
                )}
              >
                {lang.nativeName}
              </span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                )}
              >
                {lang.phraseCount}
              </span>
            </button>
          );
        })}
      </div>

      {activeLanguage?.regionNote && (
        <div className="rounded-xl border border-brand-200/80 bg-brand-50/70 px-4 py-2.5 text-xs leading-relaxed text-brand-900 dark:border-brand-800/70 dark:bg-brand-950/40 dark:text-brand-200">
          <span className="font-semibold">{activeLanguage.name} tip:</span>{' '}
          {activeLanguage.regionNote}
        </div>
      )}
    </div>
  );
}
