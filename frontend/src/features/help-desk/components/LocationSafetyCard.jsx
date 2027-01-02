import { useState } from 'react';
import { Check, Copy, ExternalLink, LocateFixed, MapPin, RefreshCw } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import {
  buildShareableLocationMessage,
  buildShareableMapUrl,
  formatCoordinatesText,
  isLocationStale,
  requestCurrentLocation,
} from '../utils/locationService';

export function LocationSafetyCard() {
  const [status, setStatus] = useState('idle');
  const [coords, setCoords] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [copied, setCopied] = useState(false);

  const stale = coords ? isLocationStale(coords) : false;

  async function handleRequestLocation() {
    setStatus('loading');
    setErrorMessage(null);
    setCopied(false);
    const result = await requestCurrentLocation();
    setStatus(result.status);
    setCoords(result.coords);
    setErrorMessage(result.message);
  }

  async function handleCopy() {
    if (!coords || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(buildShareableLocationMessage(coords));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setErrorMessage('Could not copy automatically. Select and copy the coordinates manually.');
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Location Assistance (Optional)
          </CardTitle>
          {coords && (
            <Badge variant={stale ? 'warning' : 'success'}>
              {stale ? 'Outdated — refresh' : 'Location ready'}
            </Badge>
          )}
        </div>
        <CardDescription>
          Requested only when you tap the button below. Never tracks continuously in the background.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {errorMessage && (
          <Alert variant={status === 'denied' ? 'warning' : 'error'}>
            {errorMessage}
          </Alert>
        )}

        {coords ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Coordinates &amp; Accuracy
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                {formatCoordinatesText(coords)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Captured at {new Date(coords.capturedAt).toLocaleTimeString()}
                {stale ? ' (older than 5 min — consider refreshing)' : ''}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={handleCopy} className="min-h-[40px]">
                {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy Location'}
              </Button>

              <a
                href={buildShareableMapUrl(coords)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Open Map Link
              </a>

              <Button
                size="sm"
                variant="ghost"
                onClick={handleRequestLocation}
                isLoading={status === 'loading'}
                className="min-h-[40px]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Refresh
              </Button>
            </div>
          </div>
        ) : (
          <Button
            onClick={handleRequestLocation}
            isLoading={status === 'loading'}
            className="min-h-[44px] w-full sm:w-auto"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            {status === 'idle' ? 'Get My Current Location' : 'Retry Location'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
