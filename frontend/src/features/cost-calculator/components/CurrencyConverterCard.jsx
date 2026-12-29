import { useState } from 'react';
import { ArrowRightLeft, Info } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Switch } from '../../../components/ui/Switch';
import {
  RATE_SOURCE_META,
  SUPPORTED_CURRENCIES,
  buildRateLookup,
  convertCurrency,
  formatCurrency,
  resolveExchangeRate,
} from '../currencies';

export function CurrencyConverterCard({
  settings,
  rates = [],
  errors = {},
  onChange,
  onSetManualPairRate,
}) {
  const [previewAmount, setPreviewAmount] = useState('1000');

  const rateLookup = buildRateLookup(rates);
  const baseCur = settings.base_currency || 'USD';
  const targetCur = settings.target_currency || 'INR';
  const manualRateNum = Number(settings.exchange_rate);
  const useManualOverride = settings.rate_source === 'manual' && Number.isFinite(manualRateNum) && manualRateNum > 0;

  const resolvedRate = resolveExchangeRate({
    fromCurrency: baseCur,
    toCurrency: targetCur,
    rates: rateLookup,
    manualRate: useManualOverride ? manualRateNum : null,
  });

  const conversionPreview = convertCurrency({
    amount: Number(previewAmount) || 0,
    fromCurrency: baseCur,
    toCurrency: targetCur,
    rates: rateLookup,
    manualRate: useManualOverride ? manualRateNum : null,
    conversionFeePct: Number(settings.conversion_fee_pct) || 0,
    spreadPct: Number(settings.currency_spread_pct) || 0,
  });

  const rateMeta = resolvedRate.ok
    ? RATE_SOURCE_META[resolvedRate.rateSource] || RATE_SOURCE_META.manual
    : RATE_SOURCE_META.manual;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Currency & FX Fee Configuration
            </CardTitle>
            <CardDescription>
              Configure conversion rates, FX spread, conversion fees, and emergency contingency percentage.
            </CardDescription>
          </div>
          {resolvedRate.ok && (
            <Badge variant={resolvedRate.isDemo ? 'warning' : 'neutral'}>
              {resolvedRate.isDemo ? 'DEMO RATE' : resolvedRate.rateSource}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Select
            label="Base Currency (Home / Source)"
            value={baseCur}
            error={errors.baseCurrency}
            onChange={(e) => {
              const nextBase = e.target.value;
              const nextResolved = resolveExchangeRate({
                fromCurrency: nextBase,
                toCurrency: targetCur,
                rates: rateLookup,
              });
              onChange({
                base_currency: nextBase,
                exchange_rate: nextResolved.ok ? Number(nextResolved.rate.toFixed(6)) : settings.exchange_rate,
                rate_source: nextResolved.ok ? nextResolved.rateSource : 'manual',
              });
            }}
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name} ({c.symbol})
              </option>
            ))}
          </Select>

          <Select
            label="Target Currency (Trip Display)"
            value={targetCur}
            error={errors.targetCurrency}
            onChange={(e) => {
              const nextTarget = e.target.value;
              const nextResolved = resolveExchangeRate({
                fromCurrency: baseCur,
                toCurrency: nextTarget,
                rates: rateLookup,
              });
              onChange({
                target_currency: nextTarget,
                exchange_rate: nextResolved.ok ? Number(nextResolved.rate.toFixed(6)) : settings.exchange_rate,
                rate_source: nextResolved.ok ? nextResolved.rateSource : 'manual',
              });
            }}
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name} ({c.symbol})
              </option>
            ))}
          </Select>

          <Input
            label={`Exchange Rate (1 ${baseCur} = ? ${targetCur})`}
            type="number"
            step="0.0001"
            min="0.0001"
            value={settings.exchange_rate ?? ''}
            error={errors.exchangeRate}
            hint={resolvedRate.ok ? rateMeta.label : 'No reference rate loaded — enter manually.'}
            onChange={(e) => {
              const val = e.target.value;
              onChange({ exchange_rate: val, rate_source: 'manual' });
              if (onSetManualPairRate && Number(val) > 0) {
                onSetManualPairRate(baseCur, targetCur, Number(val));
              }
            }}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="FX Conversion Fee (%)"
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={settings.conversion_fee_pct ?? 0}
            error={errors.conversionFeePct}
            onChange={(e) => onChange({ conversion_fee_pct: e.target.value })}
          />
          <Input
            label="Currency Spread (%)"
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={settings.currency_spread_pct ?? 0}
            error={errors.currencySpreadPct}
            onChange={(e) => onChange({ currency_spread_pct: e.target.value })}
          />
          <Input
            label="Contingency Buffer (%)"
            type="number"
            step="0.5"
            min="0"
            max="100"
            value={settings.contingency_pct ?? 0}
            error={errors.contingencyPct}
            onChange={(e) => onChange({ contingency_pct: e.target.value })}
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <Switch
            label="Include FX conversion fee + spread in total trip estimate"
            description="When enabled, applies conversion fee % and spread % to pre-contingency total under Hidden Fees."
            checked={Boolean(settings.applyFxFeesToTotal)}
            onChange={(checked) => onChange({ applyFxFeesToTotal: checked })}
          />
        </div>

        {/* Interactive Conversion Preview */}
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="w-full sm:w-48">
              <Input
                label={`Preview Amount (${baseCur})`}
                type="number"
                min="0"
                step="any"
                value={previewAmount}
                onChange={(e) => setPreviewAmount(e.target.value)}
              />
            </div>

            {conversionPreview.ok ? (
              <div className="flex-1 text-sm">
                <p className="text-slate-600 dark:text-slate-400">
                  Base Converted:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {formatCurrency(conversionPreview.convertedAmount, targetCur)}
                  </strong>
                  {' · '}FX Fee + Spread:{' '}
                  <strong className="text-rose-700 dark:text-rose-300">
                    {formatCurrency(
                      conversionPreview.conversionFeeAmount + conversionPreview.spreadCostAmount,
                      targetCur
                    )}
                  </strong>
                </p>
                <p className="mt-1 text-base font-bold text-brand-700 dark:text-brand-400">
                  Effective Total: {formatCurrency(conversionPreview.totalWithFees, targetCur)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-amber-700 dark:text-amber-300">
                {conversionPreview.message}
              </p>
            )}
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {rateMeta.label}
              {resolvedRate.ok && resolvedRate.lastUpdatedAt
                ? ` · Last updated: ${new Date(resolvedRate.lastUpdatedAt).toLocaleDateString()}`
                : ''}
            </span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
