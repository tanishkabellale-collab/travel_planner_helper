import { Link } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { PageHeader } from '../../../components/ui/PageHeader';
import { AccommodationSection } from '../components/AccommodationSection';
import { CurrencyConverterCard } from '../components/CurrencyConverterCard';
import { ExpenseSection } from '../components/ExpenseSection';
import { SummaryStatCards } from '../components/SummaryStatCards';
import { TransportSection } from '../components/TransportSection';
import { useCostCalculator } from '../context/CostCalculatorContext';

export function CalculatorExpensesPage() {
  const {
    bundle,
    calculation,
    rates,
    isMutating,
    saveTripAndSettings,
    setManualRateForPair,
    saveTransport,
    removeTransport,
    saveAccommodation,
    removeAccommodation,
    saveExpense,
    removeExpense,
  } = useCostCalculator();

  const trip = bundle.trip;
  const currency = calculation.primaryCurrency || trip.primary_currency || 'INR';
  const tripDates =
    trip.departure_date && trip.return_date
      ? { departureDate: trip.departure_date, returnDate: trip.return_date }
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Expense Editor"
        title="Calculator & Expenses"
        description="Manage transport, accommodation, food, fuel, activities, shopping, taxes, hidden fees, and emergency reserve."
        actions={
          <Button as={Link} to="/modules/true-cost-calculator/analytics" variant="secondary">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            View Scenarios &amp; Insights
          </Button>
        }
      />

      <SummaryStatCards calculation={calculation} />

      <CurrencyConverterCard
        settings={bundle.budgetSettings || {}}
        rates={rates}
        onChange={(patch) =>
          saveTripAndSettings({ tripData: {}, settingsData: patch })
        }
        onSetManualPairRate={setManualRateForPair}
      />

      <TransportSection
        items={bundle.transports || []}
        defaultCurrency={currency}
        defaultPassengers={calculation.travellers.total || 1}
        isMutating={isMutating}
        onSave={saveTransport}
        onDelete={removeTransport}
      />

      <AccommodationSection
        items={bundle.accommodations || []}
        defaultCurrency={currency}
        tripDates={tripDates}
        isMutating={isMutating}
        onSave={saveAccommodation}
        onDelete={removeAccommodation}
      />

      <ExpenseSection
        items={bundle.expenses || []}
        defaultCurrency={currency}
        tripDays={calculation.tripDays || 1}
        travellers={calculation.travellers}
        percentageBaseAmount={calculation.subtotals?.preContingencySubtotal || 0}
        tripDates={tripDates}
        isMutating={isMutating}
        onSave={saveExpense}
        onDelete={removeExpense}
      />
    </div>
  );
}
