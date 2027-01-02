import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Car } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { Switch } from '../../../components/ui/Switch';
import { formatCurrency } from '../../cost-calculator/currencies';
import { SOURCE_TYPE_META, TRANSPORT_TYPES } from '../constants';
import { useFairPrice } from '../context/FairPriceContext';
import { estimateTransportFare } from '../utils/pricingEngine';
import {
  buildFeature7CalculatorLink,
  computeNegotiationRange,
} from '../utils/negotiationHelper';

export function TransportFareEstimatorPage() {
  const { fareRules } = useFairPrice();

  const cities = useMemo(
    () => [...new Set(fareRules.map((r) => r.city))].sort(),
    [fareRules]
  );

  const [city, setCity] = useState('');
  const activeCity = cities.includes(city) ? city : cities[0] || '';
  const [transportType, setTransportType] = useState('taxi');
  const [distanceKm, setDistanceKm] = useState('8');
  const [durationMinutes, setDurationMinutes] = useState('25');
  const [waitingMinutes, setWaitingMinutes] = useState('0');
  const [isNight, setIsNight] = useState(false);
  const [passengers, setPassengers] = useState('2');
  const [tollsAndFees, setTollsAndFees] = useState('0');
  const [quotedFare, setQuotedFare] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');

  const activeRule = useMemo(
    () => fareRules.find((r) => r.city === activeCity && r.transport_type === transportType) || null,
    [fareRules, activeCity, transportType]
  );

  const estimate = useMemo(
    () =>
      estimateTransportFare({
        rule: activeRule,
        distanceKm,
        durationMinutes,
        waitingMinutes,
        isNight,
        passengers,
        tollsAndFees,
      }),
    [activeRule, distanceKm, durationMinutes, waitingMinutes, isNight, passengers, tollsAndFees]
  );

  const negotiation = useMemo(
    () =>
      estimate.ok
        ? computeNegotiationRange({
            estimatedLow: estimate.estimatedLow,
            estimatedTotal: estimate.estimatedTotal,
            estimatedHigh: estimate.estimatedHigh,
            quotedFare: quotedFare ? Number(quotedFare) : null,
          })
        : null,
    [estimate, quotedFare]
  );

  const feature7Link = estimate.ok
    ? buildFeature7CalculatorLink({
        transport_mode: transportType,
        provider: activeRule?.rule_label || `${activeCity} ${transportType}`,
        origin: origin || activeCity,
        destination: destination || activeCity,
        base_price: estimate.estimatedTotal,
        currency: estimate.currency,
        source: 'fair_price_guide',
      })
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="brand">Fare Estimator</Badge>}
        title="Transport Fare Estimator"
        description="Estimate local taxi, auto-rickshaw, transit, and airport transfer fares from configurable baseline tariff rules."
      />

      <Alert variant="info">
        Estimated figures use stored baseline fare rules and are <strong>not</strong> real-time ride-hailing quotes or guaranteed provider fares.
      </Alert>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Car className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Ride Parameters
            </CardTitle>
            <CardDescription>Select city, mode, distance, duration, and extras.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="City" value={activeCity} onChange={(e) => setCity(e.target.value)}>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>

              <Select
                label="Transport Type"
                value={transportType}
                onChange={(e) => setTransportType(e.target.value)}
              >
                {TRANSPORT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>

              <Input
                label="Distance (km)"
                type="number"
                step="0.5"
                min="0"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
              />

              <Input
                label="Estimated Duration (min)"
                type="number"
                step="1"
                min="0"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />

              <Input
                label="Waiting Time (min)"
                type="number"
                step="1"
                min="0"
                value={waitingMinutes}
                onChange={(e) => setWaitingMinutes(e.target.value)}
              />

              <Input
                label="Passengers"
                type="number"
                step="1"
                min="1"
                max="20"
                value={passengers}
                onChange={(e) => setPassengers(e.target.value)}
              />

              <Input
                label="Tolls / Additional Fees"
                type="number"
                step="0.5"
                min="0"
                value={tollsAndFees}
                onChange={(e) => setTollsAndFees(e.target.value)}
              />

              <Input
                label="Quoted Fare to Compare (Optional)"
                type="number"
                step="1"
                min="0"
                placeholder="Enter driver quote"
                value={quotedFare}
                onChange={(e) => setQuotedFare(e.target.value)}
              />

              <Input
                label="Starting Location (Optional)"
                placeholder="e.g. Airport Terminal 2"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
              />

              <Input
                label="Destination (Optional)"
                placeholder="e.g. Colaba / City Centre"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-1 dark:border-slate-800 dark:bg-slate-800/40">
              <Switch
                label="Night-time ride"
                description="Applies configured late-night surcharge percentage where applicable."
                checked={isNight}
                onChange={setIsNight}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Estimated Fare Breakdown</CardTitle>
              {activeRule && (
                <Badge variant={SOURCE_TYPE_META[activeRule.source_type]?.variant || 'neutral'}>
                  {SOURCE_TYPE_META[activeRule.source_type]?.label || activeRule.source_type}
                </Badge>
              )}
            </div>
            <CardDescription>
              {activeRule ? activeRule.rule_label : 'No fare rule available for this selection.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!estimate.ok ? (
              <Alert variant="warning" title="Fare rule unavailable">
                {estimate.message} Try choosing another city or transport type.
              </Alert>
            ) : (
              <>
                {(estimate.isDemo || estimate.isOutdated) && (
                  <Alert variant="warning">
                    {estimate.isDemo
                      ? 'This estimate uses clearly labelled DEMO DATA tariff rules.'
                      : 'This tariff rule has not been verified in over 180 days — confirm locally.'}
                  </Alert>
                )}

                <div className="rounded-xl bg-brand-50/70 p-4 dark:bg-brand-950/30">
                  <p className="text-xs font-medium uppercase tracking-wide text-brand-800 dark:text-brand-300">
                    Estimated Total
                  </p>
                  <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-slate-100">
                    {formatCurrency(estimate.estimatedTotal, estimate.currency)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Typical band: {formatCurrency(estimate.estimatedLow, estimate.currency)} –{' '}
                    {formatCurrency(estimate.estimatedHigh, estimate.currency)} ·{' '}
                    {formatCurrency(estimate.perPassenger, estimate.currency)} / passenger
                  </p>
                </div>

                <dl className="space-y-2 text-sm">
                  {[
                    ['Base fare', estimate.breakdown.baseFare],
                    ['Distance charge', estimate.breakdown.distanceCharge],
                    ['Duration charge', estimate.breakdown.durationCharge],
                    ['Waiting charge', estimate.breakdown.waitingCharge],
                    [
                      `Night surcharge (${estimate.breakdown.nightSurchargePct}%)`,
                      estimate.breakdown.nightSurcharge,
                    ],
                    ['Tolls & extra fees', estimate.breakdown.tollsAndFees],
                  ].map(([label, val]) => (
                    <div key={label} className="flex items-center justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                      <dt className="text-slate-600 dark:text-slate-400">{label}</dt>
                      <dd className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(val, estimate.currency)}
                      </dd>
                    </div>
                  ))}
                </dl>

                {estimate.breakdown.minimumApplied && (
                  <p className="text-xs font-medium text-brand-700 dark:text-brand-400">
                    Minimum fare floor was applied to the metered subtotal.
                  </p>
                )}

                {negotiation && (
                  <Alert
                    variant={negotiation.overchargeWarning ? 'error' : 'info'}
                    title={`Negotiation range: ${formatCurrency(negotiation.recommendedMin, estimate.currency)} – ${formatCurrency(negotiation.recommendedMax, estimate.currency)}`}
                  >
                    {negotiation.summary}
                  </Alert>
                )}

                {feature7Link && (
                  <Button as={Link} to={feature7Link} variant="secondary" size="sm" className="w-full sm:w-auto">
                    Add to True Cost Calculator (Feature #7)
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}

                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {estimate.assumptions}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
