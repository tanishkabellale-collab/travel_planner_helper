import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { config } from '../../services/config';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-2">
          <BrandLogo />
          <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
            A modular travel companion workspace — foundation preview. Module integrations are under active development.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-300"
        >
          <Link to="/" className="transition-colors hover:text-brand-700 dark:hover:text-brand-400">
            Home
          </Link>
          <Link to="/dashboard" className="transition-colors hover:text-brand-700 dark:hover:text-brand-400">
            Dashboard
          </Link>
          <Link to="/login" className="transition-colors hover:text-brand-700 dark:hover:text-brand-400">
            Log in
          </Link>
          <Link to="/register" className="transition-colors hover:text-brand-700 dark:hover:text-brand-400">
            Register
          </Link>
          {config.supportEmail && (
            <a
              href={`mailto:${config.supportEmail}`}
              className="transition-colors hover:text-brand-700 dark:hover:text-brand-400"
            >
              Support
            </a>
          )}
        </nav>
      </div>
      <div className="border-t border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-slate-400">
          <p>© {new Date().getFullYear()} {config.appName}. Foundation build.</p>
          <p>Environment: {config.appEnv}</p>
        </div>
      </div>
    </footer>
  );
}
