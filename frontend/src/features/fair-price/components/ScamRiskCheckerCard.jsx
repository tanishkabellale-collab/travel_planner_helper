import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ShieldCheck, ShieldAlert } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { analyzeScamRisk } from '../utils/scamRiskDetector';

const LEVEL_VARIANT = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
};

export function ScamRiskCheckerCard() {
  const [description, setDescription] = useState('');
  const [quotedPrice, setQuotedPrice] = useState('');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('unknown');
  const [approachedByStranger, setApproachedByStranger] = useState(false);
  const [refusesMeterOrReceipt, setRefusesMeterOrReceipt] = useState(false);
  const [pressureToPayNow, setPressureToPayNow] = useState(false);
  const [result, setResult] = useState(null);

  function handleAnalyze(e) {
    e.preventDefault();
    const res = analyzeScamRisk({
      description,
      quotedPrice: quotedPrice ? Number(quotedPrice) : null,
      expectedTypicalPrice: expectedPrice ? Number(expectedPrice) : null,
      paymentMethod,
      approachedByStranger,
      refusesMeterOrReceipt,
      pressureToPayNow,
    });
    setResult(res);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            Interactive Scam Risk Checker (0–100)
          </CardTitle>
          <Badge variant="brand">Rule-Based Analysis</Badge>
        </div>
        <CardDescription>
          Describe a quote, ride, tour offer, or payment request to assess common tourist-fraud warning signs.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="scam-desc" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Situation Description
            </label>
            <textarea
              id="scam-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Driver says meter is broken, wants fixed price and scan QR code now..."
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:ring-2 focus:ring-brand-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Quoted Price (Optional)"
              type="number"
              min="0"
              value={quotedPrice}
              onChange={(e) => setQuotedPrice(e.target.value)}
            />
            <Input
              label="Typical Expected Price"
              type="number"
              min="0"
              value={expectedPrice}
              onChange={(e) => setExpectedPrice(e.target.value)}
            />
            <Select
              label="Payment Method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="unknown">Not specified</option>
              <option value="cash">Cash</option>
              <option value="card">Credit / Debit Card</option>
              <option value="upi_qr">UPI / QR Code</option>
              <option value="wire_transfer">Direct Wire / Bank Transfer</option>
              <option value="platform_escrow">Verified Booking Platform</option>
            </Select>
          </div>

          <div className="grid gap-2 text-xs text-slate-700 sm:grid-cols-3 dark:text-slate-300">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={approachedByStranger} onChange={(e) => setApproachedByStranger(e.target.checked)} />
              Unsolicited stranger/tout
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={refusesMeterOrReceipt} onChange={(e) => setRefusesMeterOrReceipt(e.target.checked)} />
              Refuses meter or receipt
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pressureToPayNow} onChange={(e) => setPressureToPayNow(e.target.checked)} />
              Pressure to pay immediately
            </label>
          </div>

          <Button type="submit">Assess Scam Risk</Button>
        </form>

        {result && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {result.level === 'low' ? (
                  <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" />
                )}
                <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Risk Score: {result.score}/100
                </span>
              </div>
              <Badge variant={LEVEL_VARIANT[result.level]} className="uppercase">
                {result.level} risk
              </Badge>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300">{result.explanation}</p>

            {result.immediateActions.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Immediate Recommended Actions:</p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                  {result.immediateActions.map((a) => <li key={a}>{a}</li>)}
                </ul>
              </div>
            )}

            <Alert variant="info">{result.disclaimer}</Alert>

            {(result.level === 'high' || result.level === 'critical') && (
              <div className="flex flex-wrap gap-2">
                <Button as={Link} to="/modules/travel-help-desk" size="sm" variant="secondary">
                  Open Help Now / SOS (112 / 1930)
                </Button>
                <Button as={Link} to="/modules/fair-price-guide/reports" size="sm" variant="ghost">
                  Submit Community Report
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
