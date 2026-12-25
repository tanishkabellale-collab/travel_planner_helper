import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export const Select = forwardRef(function Select(
  {
    label,
    error,
    hint,
    id: explicitId,
    className,
    containerClassName,
    required,
    children,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const id = explicitId || generatedId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-slate-800 dark:text-slate-200"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={id}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'block h-10 w-full appearance-none rounded-lg border bg-white pl-3.5 pr-10 text-sm text-slate-900 transition-colors duration-150',
            'dark:bg-slate-950 dark:text-slate-100',
            error
              ? 'border-rose-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 dark:border-rose-500'
              : 'border-slate-300 hover:border-slate-400 focus:border-brand-700 focus:ring-2 focus:ring-brand-600/20 dark:border-slate-700 dark:hover:border-slate-600 dark:focus:border-brand-400 dark:focus:ring-brand-400/20',
            'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:disabled:bg-slate-800/70 dark:disabled:text-slate-500',
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
          aria-hidden="true"
        />
      </div>
      {hint && !error && (
        <p id={hintId} className="text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
});
