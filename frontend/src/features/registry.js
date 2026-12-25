import {
  Calculator,
  CalendarRange,
  Languages,
  LifeBuoy,
  ShieldAlert,
} from 'lucide-react';

/**
 * Single source of truth for the platform's five independent feature modules.
 * Dashboard cards, sidebar links, and placeholder routes all read from here.
 *
 * Each feature lives independently under `frontend/src/features/<featureDir>/`.
 */
export const TRAVEL_MODULES = Object.freeze([
  {
    slug: 'true-cost-calculator',
    featureDir: 'cost-calculator',
    title: 'True Cost Calculator',
    shortTitle: 'True Cost',
    path: '/modules/true-cost-calculator',
    status: 'planned',
    statusLabel: 'Coming soon',
    category: 'Budgeting',
    description:
      'Estimate total trip expenses including hidden fees, taxes, transit transfers, and exchange rate spreads before you book.',
    icon: Calculator,
    accentClass: 'bg-teal-50 text-teal-700 border-teal-100 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70',
    plannedCapabilities: [
      'Door-to-door trip cost breakdowns',
      'Currency conversion & FX spread awareness',
      'Hidden fee and local tax line items',
    ],
  },
  {
    slug: 'fair-price-guide',
    featureDir: 'fair-price',
    title: 'Fair Price Guide & Tourist Scam Alerts',
    shortTitle: 'Fair Price & Alerts',
    path: '/modules/fair-price-guide',
    status: 'planned',
    statusLabel: 'Coming soon',
    category: 'Safety & Value',
    description:
      'Check typical local prices for rides, meals, and goods alongside verified alerts for common tourist overcharging tactics.',
    icon: ShieldAlert,
    accentClass: 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    plannedCapabilities: [
      'Category price benchmarks by destination',
      'Common scam pattern summaries and tips',
      'Quick pre-negotiation reference view',
    ],
  },
  {
    slug: 'smart-phrasebook',
    featureDir: 'phrasebook',
    title: 'Smart Travel Phrasebook',
    shortTitle: 'Phrasebook',
    path: '/modules/smart-phrasebook',
    status: 'ui-ready',
    statusLabel: 'UI ready',
    category: 'Communication',
    description:
      'Access essential situational phrases for transit, dining, lodging, and urgent moments — with pronunciation, Show Local cards, bookmarks, and custom phrases.',
    icon: Languages,
    accentClass: 'bg-sky-50 text-sky-700 border-sky-100 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
    plannedCapabilities: [
      'Context-grouped everyday and urgent phrases',
      'Phonetic pronunciation guides & Show Local card',
      'Supabase-backed bookmarks and custom phrases',
    ],
  },
  {
    slug: 'unified-trip-planner',
    featureDir: 'trip-planner',
    title: 'Unified Trip Planner',
    shortTitle: 'Trip Planner',
    path: '/modules/unified-trip-planner',
    status: 'planned',
    statusLabel: 'Coming soon',
    category: 'Itinerary',
    description:
      'Organize flights, stays, daily activities, and travel notes into one coherent timeline connected to your budget and alerts.',
    icon: CalendarRange,
    accentClass: 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70',
    plannedCapabilities: [
      'Day-by-day itinerary structuring',
      'Booking references and transit connections',
      'Cross-module links to trip costs and phrases',
    ],
  },
  {
    slug: 'travel-help-desk',
    featureDir: 'help-desk',
    title: 'Travel Help Desk & Emergency Assistance',
    shortTitle: 'Help Desk',
    path: '/modules/travel-help-desk',
    status: 'planned',
    statusLabel: 'Coming soon',
    category: 'Support',
    description:
      'Quickly reach local emergency numbers, embassy details, insurance contacts, and step-by-step guidance when plans go sideways.',
    icon: LifeBuoy,
    accentClass: 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    plannedCapabilities: [
      'Destination emergency directory',
      'Embassy and consulate contact cards',
      'Incident checklists for lost documents or delays',
    ],
  },
]);

export function getModuleBySlug(slug) {
  return TRAVEL_MODULES.find((item) => item.slug === slug) || null;
}
