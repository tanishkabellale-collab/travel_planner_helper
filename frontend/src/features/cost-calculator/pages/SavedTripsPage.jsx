import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, FolderOpen, PlusCircle, Trash2 } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { useCostCalculator } from '../context/CostCalculatorContext';
import { formatCurrency } from '../currencies';

export function SavedTripsPage() {
  const navigate = useNavigate();
  const {
    savedTrips,
    canPersist,
    isMutating,
    openSavedTrip,
    cloneSavedTrip,
    removeSavedTrip,
    startNewDraft,
  } = useCostCalculator();

  const [search, setSearch] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return savedTrips;
    return savedTrips.filter((t) =>
      [t.trip_name, t.destination_city, t.destination_country, t.primary_currency]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [savedTrips, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Cloud Persistence"
        title="Saved Trips"
        description="Open, duplicate, or manage your Supabase-saved trips. Shared directly with Feature #10 Unified Trip Planner."
        actions={
          <Button
            onClick={() => {
              startNewDraft();
              navigate('/modules/true-cost-calculator/configure');
            }}
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            New Trip
          </Button>
        }
      />

      {!canPersist && (
        <Alert variant="warning" title="Sign in online to access saved trips">
          Cloud-saved trips require Supabase configuration and an authenticated session. Guest drafts remain saved locally on this device.
        </Alert>
      )}

      <Card>
        <CardContent className="pt-5">
          <Input
            label="Search Saved Trips"
            placeholder="Filter by trip name, city, country, or currency..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No saved trips found"
          description={
            canPersist
              ? 'Save a trip from Trip Config to keep its costs synced with Supabase and Feature #10.'
              : 'Sign in online to view your saved trips.'
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((trip) => (
            <Card key={trip.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{trip.trip_name}</CardTitle>
                  <Badge variant="brand">{trip.primary_currency}</Badge>
                </div>
                <CardDescription>
                  {[trip.destination_city, trip.destination_country].filter(Boolean).join(', ')} ·{' '}
                  {trip.departure_date} → {trip.return_date}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Target budget:{' '}
                  <strong>{formatCurrency(trip.target_budget || 0, trip.primary_currency)}</strong>
                  {trip.cached_grand_total !== null && trip.cached_grand_total !== undefined
                    ? ` · Cached est.: ${formatCurrency(trip.cached_grand_total, trip.primary_currency)}`
                    : ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      await openSavedTrip(trip.id);
                      navigate('/modules/true-cost-calculator');
                    }}
                  >
                    <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Open
                  </Button>
                  <Button
                    as={Link}
                    to={`/modules/unified-trip-planner/${trip.id}`}
                    size="sm"
                    variant="secondary"
                  >
                    Open in Trip Planner
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => cloneSavedTrip(trip.id)}
                    aria-label={`Duplicate ${trip.trip_name}`}
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Duplicate
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPendingDelete(trip)}
                    aria-label={`Delete ${trip.trip_name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(pendingDelete)}
        title="Delete saved trip"
        description={`Permanently delete "${pendingDelete?.trip_name}" and its associated cost records?`}
        isLoading={isMutating}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) {
            await removeSavedTrip(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
