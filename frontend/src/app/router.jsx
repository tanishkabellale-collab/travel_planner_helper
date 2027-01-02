import { Suspense, lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { Spinner } from '../components/ui/Spinner';
import { PublicLayout } from '../components/layout/PublicLayout';
import { AppLayout } from '../components/layout/AppLayout';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { DashboardPage } from '../pages/DashboardPage';
import { ProfilePage } from '../pages/ProfilePage';
import { SettingsPage } from '../pages/SettingsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ModulePlaceholderPage } from '../features/ModulePlaceholderPage';
import { PhrasebookHomePage } from '../features/phrasebook/pages/PhrasebookHomePage';
import { LanguageSelectionPage } from '../features/phrasebook/pages/LanguageSelectionPage';
import { PhraseCategoriesPage } from '../features/phrasebook/pages/PhraseCategoriesPage';
import { PhraseSearchPage } from '../features/phrasebook/pages/PhraseSearchPage';
import { PhraseDetailPage } from '../features/phrasebook/pages/PhraseDetailPage';
import { FavoritesPage } from '../features/phrasebook/pages/FavoritesPage';
import { CollectionsPage } from '../features/phrasebook/pages/CollectionsPage';
import { OfflinePacksPage } from '../features/phrasebook/pages/OfflinePacksPage';
import { EmergencyPhraseModePage } from '../features/phrasebook/pages/EmergencyPhraseModePage';
import { FairPriceProvider } from '../features/fair-price/context/FairPriceContext';
import { FairPriceShell } from '../features/fair-price/components/FairPriceShell';
import { FairPriceOverviewPage } from '../features/fair-price/pages/FairPriceOverviewPage';
import { LocalPriceIntelligencePage } from '../features/fair-price/pages/LocalPriceIntelligencePage';
import { TransportFareEstimatorPage } from '../features/fair-price/pages/TransportFareEstimatorPage';
import { ScamIntelligencePage } from '../features/fair-price/pages/ScamIntelligencePage';
import { PriceComparisonPage } from '../features/fair-price/pages/PriceComparisonPage';
import { CommunityReportsPage } from '../features/fair-price/pages/CommunityReportsPage';
import { TripPlannerProvider } from '../features/trip-planner/context/TripPlannerContext';
import { TripPlannerShell } from '../features/trip-planner/components/TripPlannerShell';
import { TripPlannerDashboardPage } from '../features/trip-planner/pages/TripPlannerDashboardPage';
import { TripFormPage } from '../features/trip-planner/pages/TripFormPage';
import { TripDetailPage } from '../features/trip-planner/pages/TripDetailPage';
import { ItineraryBuilderPage } from '../features/trip-planner/pages/ItineraryBuilderPage';
import { TripAnalyticsPage } from '../features/trip-planner/pages/TripAnalyticsPage';
import { HelpDeskProvider } from '../features/help-desk/context/HelpDeskContext';
import { HelpDeskShell } from '../features/help-desk/components/HelpDeskShell';
import { HelpDeskDashboardPage } from '../features/help-desk/pages/HelpDeskDashboardPage';
import { EmergencyContactsPage } from '../features/help-desk/pages/EmergencyContactsPage';
import { IncidentReportPage } from '../features/help-desk/pages/IncidentReportPage';
import { IncidentDetailsPage } from '../features/help-desk/pages/IncidentDetailsPage';
import { DocumentVaultPage } from '../features/help-desk/pages/DocumentVaultPage';
import { CostCalculatorProvider } from '../features/cost-calculator/context/CostCalculatorContext';
import { CostCalculatorShell } from '../features/cost-calculator/components/CostCalculatorShell';

const CostCalculatorOverviewPage = lazy(() =>
  import('../features/cost-calculator/pages/CostCalculatorOverviewPage').then((m) => ({
    default: m.CostCalculatorOverviewPage,
  }))
);
const TripConfigurationPage = lazy(() =>
  import('../features/cost-calculator/pages/TripConfigurationPage').then((m) => ({
    default: m.TripConfigurationPage,
  }))
);
const CalculatorExpensesPage = lazy(() =>
  import('../features/cost-calculator/pages/CalculatorExpensesPage').then((m) => ({
    default: m.CalculatorExpensesPage,
  }))
);
const BudgetAnalyticsPage = lazy(() =>
  import('../features/cost-calculator/pages/BudgetAnalyticsPage').then((m) => ({
    default: m.BudgetAnalyticsPage,
  }))
);
const SavedTripsPage = lazy(() =>
  import('../features/cost-calculator/pages/SavedTripsPage').then((m) => ({
    default: m.SavedTripsPage,
  }))
);
const CostReportsPage = lazy(() =>
  import('../features/cost-calculator/pages/CostReportsPage').then((m) => ({
    default: m.CostReportsPage,
  }))
);

function Feature7RouteFallback() {
  return (
    <div className="flex min-h-[200px] items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
      <Spinner size="md" />
      <span className="text-sm text-slate-600 dark:text-slate-400">
        Loading True Cost Calculator...
      </span>
    </div>
  );
}

function withFeature7Suspense(element) {
  return <Suspense fallback={<Feature7RouteFallback />}>{element}</Suspense>;
}

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/dashboard', element: <DashboardPage /> },
      { path: '/profile', element: <ProfilePage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '/modules/smart-phrasebook', element: <PhrasebookHomePage /> },
      { path: '/modules/smart-phrasebook/languages', element: <LanguageSelectionPage /> },
      { path: '/modules/smart-phrasebook/categories', element: <PhraseCategoriesPage /> },
      { path: '/modules/smart-phrasebook/search', element: <PhraseSearchPage /> },
      { path: '/modules/smart-phrasebook/phrases/:phraseId', element: <PhraseDetailPage /> },
      { path: '/modules/smart-phrasebook/favorites', element: <FavoritesPage /> },
      { path: '/modules/smart-phrasebook/collections', element: <CollectionsPage /> },
      { path: '/modules/smart-phrasebook/offline', element: <OfflinePacksPage /> },
      { path: '/modules/smart-phrasebook/emergency', element: <EmergencyPhraseModePage /> },
      {
        path: '/modules/fair-price-guide',
        element: (
          <FairPriceProvider>
            <FairPriceShell />
          </FairPriceProvider>
        ),
        children: [
          { index: true, element: <FairPriceOverviewPage /> },
          { path: 'intelligence', element: <LocalPriceIntelligencePage /> },
          { path: 'transport', element: <TransportFareEstimatorPage /> },
          { path: 'scams', element: <ScamIntelligencePage /> },
          { path: 'compare', element: <PriceComparisonPage /> },
          { path: 'reports', element: <CommunityReportsPage /> },
        ],
      },
      {
        path: '/modules/unified-trip-planner',
        element: (
          <TripPlannerProvider>
            <TripPlannerShell />
          </TripPlannerProvider>
        ),
        children: [
          { index: true, element: <TripPlannerDashboardPage /> },
          { path: 'create', element: <TripFormPage /> },
          { path: 'analytics', element: <TripAnalyticsPage /> },
          { path: ':tripId', element: <TripDetailPage /> },
          { path: ':tripId/edit', element: <TripFormPage /> },
          { path: ':tripId/itinerary', element: <ItineraryBuilderPage /> },
        ],
      },
      {
        path: '/modules/travel-help-desk',
        element: (
          <HelpDeskProvider>
            <HelpDeskShell />
          </HelpDeskProvider>
        ),
        children: [
          { index: true, element: <HelpDeskDashboardPage /> },
          { path: 'emergency-contacts', element: <EmergencyContactsPage /> },
          { path: 'report', element: <IncidentReportPage /> },
          { path: 'incidents/:incidentId', element: <IncidentDetailsPage /> },
          { path: 'documents', element: <DocumentVaultPage /> },
        ],
      },
      {
        path: '/modules/true-cost-calculator',
        element: (
          <CostCalculatorProvider>
            <CostCalculatorShell />
          </CostCalculatorProvider>
        ),
        children: [
          { index: true, element: withFeature7Suspense(<CostCalculatorOverviewPage />) },
          { path: 'configure', element: withFeature7Suspense(<TripConfigurationPage />) },
          { path: 'calculator', element: withFeature7Suspense(<CalculatorExpensesPage />) },
          { path: 'analytics', element: withFeature7Suspense(<BudgetAnalyticsPage />) },
          { path: 'trips', element: withFeature7Suspense(<SavedTripsPage />) },
          { path: 'reports', element: withFeature7Suspense(<CostReportsPage />) },
        ],
      },
      { path: '/modules/:slug', element: <ModulePlaceholderPage /> },
    ],
  },
]);
