import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import {
  RISK_LEVEL_META,
  SCAM_CATEGORIES,
  SCAM_CATEGORY_MAP,
  VERIFICATION_STATUS_META,
} from '../constants';
import { useFairPrice } from '../context/FairPriceContext';
import { filterScamGuides } from '../utils/pricingEngine';
import { computeScamAnalytics } from '../utils/scamAnalytics';
import { ScamRiskCheckerCard } from '../components/ScamRiskCheckerCard';

export function ScamIntelligencePage() {
  const { scamGuides, myReports } = useFairPrice();
  const [search, setSearch] = useState('');
  const [destination, setDestination] = useState('');
  const [category, setCategory] = useState('');
  const [riskLevel, setRiskLevel] = useState('');
  const [selectedScam, setSelectedScam] = useState(null);

  const analytics = useMemo(
    () => computeScamAnalytics(scamGuides, myReports),
    [scamGuides, myReports]
  );

  const destinations = useMemo(
    () =>
      [...new Set(scamGuides.flatMap((s) => [s.country, s.city]).filter((v) => v && v !== 'All Cities'))].sort(),
    [scamGuides]
  );

  const filtered = useMemo(
    () => filterScamGuides(scamGuides, { search, destination, category, riskLevel }),
    [scamGuides, search, destination, category, riskLevel]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="warning">Scam Intelligence</Badge>}
        title="Tourist Scam Alerts & Prevention"
        description="Analyze suspicious quotes/offers, view reporting trends with sample-size transparency, and search verified prevention guides."
      />

      {/* Interactive Scam Risk Checker (0–100) */}
      <ScamRiskCheckerCard />

      {/* Intelligence Analytics Summary */}
      <section aria-label="Scam intelligence analytics" className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Advisories', analytics.totalAdvisories, `${analytics.demoCount} demo / ${analytics.verifiedCount} verified`],
            ['Critical / High Risk', analytics.riskDistribution.critical + analytics.riskDistribution.high, `${analytics.riskDistribution.critical} critical · ${analytics.riskDistribution.high} high`],
            ['Medium / Low Risk', analytics.riskDistribution.medium + analytics.riskDistribution.low, `${analytics.riskDistribution.medium} medium · ${analytics.riskDistribution.low} low`],
            ['Unverified Reports', analytics.communityUnverifiedCount, 'Pending moderation'],
          ].map(([label, val, hint]) => (
            <Card key={label}>
              <CardContent className="py-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {label}
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{val}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <Alert variant="info" title="Sample size & confidence limitation">
          {analytics.confidenceNotice}
        </Alert>
      </section>

      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label="Search Scams"
              placeholder="Taxi, ticket, exchange..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              label="Destination"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            >
              <option value="">All destinations</option>
              {destinations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {SCAM_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
            <Select
              label="Risk Level"
              value={riskLevel}
              onChange={(e) => setRiskLevel(e.target.value)}
            >
              <option value="">All risk levels</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No scam advisories match your filters"
          description="Try clearing search keywords or switching destination, category, or risk level."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((scam) => {
            const riskMeta = RISK_LEVEL_META[scam.risk_level] || RISK_LEVEL_META.medium;
            const verifyMeta =
              VERIFICATION_STATUS_META[scam.verification_status] ||
              VERIFICATION_STATUS_META.general_awareness;

            return (
              <Card key={scam.id} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={riskMeta.variant}>{riskMeta.label}</Badge>
                    <Badge variant={verifyMeta.variant}>{verifyMeta.label}</Badge>
                    {scam.is_demo && <Badge variant="warning">DEMO</Badge>}
                  </div>
                  <CardTitle className="mt-2 text-base">{scam.title}</CardTitle>
                  <CardDescription>
                    {SCAM_CATEGORY_MAP[scam.category]?.label || scam.category} · {scam.city}, {scam.country}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {scam.summary}
                  </p>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Reviewed: {new Date(scam.last_reviewed_at).toLocaleDateString()}
                    </span>
                    <Button size="sm" variant="secondary" onClick={() => setSelectedScam(scam)}>
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {selectedScam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={selectedScam.title}
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={RISK_LEVEL_META[selectedScam.risk_level]?.variant || 'warning'}>
                    {RISK_LEVEL_META[selectedScam.risk_level]?.label || selectedScam.risk_level}
                  </Badge>
                  <Badge
                    variant={
                      VERIFICATION_STATUS_META[selectedScam.verification_status]?.variant || 'brand'
                    }
                  >
                    {VERIFICATION_STATUS_META[selectedScam.verification_status]?.label ||
                      selectedScam.verification_status}
                  </Badge>
                </div>
                <h2 className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {selectedScam.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedScam.city}, {selectedScam.country} · {selectedScam.source_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedScam(null)}
                aria-label="Close scam details"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">How it typically works</h3>
                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedScam.how_it_works}
                </p>
              </div>

              {selectedScam.warning_signs?.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    Warning Signs
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                    {selectedScam.warning_signs.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedScam.how_to_avoid?.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    How to Avoid It
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                    {selectedScam.how_to_avoid.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedScam.what_to_do?.length > 0 && (
                <Alert variant="info" title="What to do if affected">
                  <ul className="list-disc space-y-1 pl-4">
                    {selectedScam.what_to_do.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </Alert>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-200 px-6 py-3 dark:border-slate-800">
              <Button variant="secondary" onClick={() => setSelectedScam(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
