import { useId } from 'react';
import { cn } from '../../utils/cn';

export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  id: explicitId,
}) {
  const generatedId = useId();
  const id = explicitId || generatedId;
  const descriptionId = description ? `${id}-description` : undefined;

  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className={cn(
            'block text-sm font-medium text-slate-900 dark:text-slate-100',
            disabled ? 'cursor-not-allowed text-slate-500' : 'cursor-pointer'
          )}
        >
          {label}
        </label>
        {description && (
          <p id={descriptionId} className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={descriptionId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors duration-150',
          checked ? 'bg-brand-700 dark:bg-brand-500' : 'bg-slate-300 dark:bg-slate-700',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-150',
            checked ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      </button>
    </div>
  );
}
