import { NavLink } from 'react-router-dom';
import {
  Bookmark,
  Download,
  FolderHeart,
  Globe2,
  Grid,
  Home,
  Search,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { cn } from '../../../utils/cn';

const SUB_NAV = [
  { to: '/modules/smart-phrasebook', label: 'Home', icon: Home, end: true },
  { to: '/modules/smart-phrasebook/languages', label: 'Languages', icon: Globe2 },
  { to: '/modules/smart-phrasebook/categories', label: 'Categories', icon: Grid },
  { to: '/modules/smart-phrasebook/search', label: 'Search', icon: Search },
  { to: '/modules/smart-phrasebook/favorites', label: 'Favorites', icon: Bookmark },
  { to: '/modules/smart-phrasebook/collections', label: 'Collections', icon: FolderHeart },
  { to: '/modules/smart-phrasebook/offline', label: 'Offline Packs', icon: Download },
  { to: '/modules/smart-phrasebook/emergency', label: 'Emergency', icon: ShieldAlert },
];

export function PhrasebookShell({ selectedLanguage, onLanguageChange, languages = [], children }) {
  const isOnline = useOnlineStatus();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <nav aria-label="Phrasebook sections" className="flex flex-wrap items-center gap-1">
          {SUB_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors sm:text-sm',
                    isActive
                      ? 'bg-brand-50 text-brand-800 dark:bg-brand-950/70 dark:text-brand-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  )
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {languages.length > 0 && onLanguageChange && (
            <select
              aria-label="Active destination language"
              value={selectedLanguage}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.native_name})
                </option>
              ))}
            </select>
          )}
          <Badge variant={isOnline ? 'success' : 'warning'}>
            {isOnline ? (
              <>
                <Wifi className="h-3 w-3" aria-hidden="true" />
                Online
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" aria-hidden="true" />
                Offline
              </>
            )}
          </Badge>
        </div>
      </div>

      {children}
    </div>
  );
}
