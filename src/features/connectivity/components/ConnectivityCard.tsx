import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import {
  getDirectionsUrl,
  getReliabilityTier,
} from "@/features/connectivity/lib/connectivity-service";
import type { ConnectivityLocation } from "@/features/connectivity/types";

interface ConnectivityCardProps {
  spot: ConnectivityLocation;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

function formatDistanceLabel(distanceMeters: number): string {
  if (distanceMeters < 1000) {
    return `${distanceMeters} m away`;
  }
  return `${(distanceMeters / 1000).toFixed(1)} km away`;
}

export function ConnectivityCard({ spot, isSelected, onSelect }: ConnectivityCardProps) {
  const reliability = getReliabilityTier(spot.reliabilityScore);
  const directionsUrl = getDirectionsUrl(spot.coordinates.lat, spot.coordinates.lng);

  return (
    <article
      id={`spot-card-${spot.id}`}
      className={[
        "rounded-2xl border bg-surface-elevated p-5 transition-colors",
        isSelected ? "border-accent ring-2 ring-accent/20" : "border-border-subtle",
      ].join(" ")}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="navy">{spot.category}</Badge>
          <Badge variant={reliability.variant}>
            Reliability {spot.reliabilityScore}% · {reliability.label}
          </Badge>
          {typeof spot.distanceMeters === "number" ? (
            <Badge variant="accent">{formatDistanceLabel(spot.distanceMeters)}</Badge>
          ) : null}
        </div>

        <Badge variant="amber">{spot.isDemo ? "Demo Data" : spot.provenance}</Badge>
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onSelect(spot.id)}
            aria-pressed={isSelected}
            className="text-left text-base font-semibold tracking-tight text-navy-brand hover:text-accent"
          >
            {spot.name}
          </button>
          <p className="mt-1 text-xs font-medium text-text-muted">{spot.area}</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-border-subtle bg-surface p-3.5 text-xs sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Internet Speed (Demo)</dt>
          <dd className="mt-0.5 font-semibold text-text-primary">{spot.speedMbps.label}</dd>
        </div>

        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Last Tested</dt>
          <dd className="mt-0.5 font-mono font-medium text-text-primary">{spot.lastTestedDate}</dd>
        </div>

        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Security</dt>
          <dd className="mt-0.5 text-text-primary">{spot.security.summary}</dd>
        </div>

        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Charging</dt>
          <dd className="mt-0.5 text-text-primary">{spot.chargingAvailability}</dd>
        </div>

        <div className="min-w-0 sm:col-span-2">
          <dt className="font-mono text-[11px] text-text-muted">Seating</dt>
          <dd className="mt-0.5 text-text-primary">{spot.seatingAvailability}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <LinkButton href={`/connectivity/${spot.slug}`} variant="primary" size="sm">
            View Details
          </LinkButton>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-surface-muted"
          >
            <span>Get Directions</span>
            <ExternalLinkIcon className="h-3.5 w-3.5 text-text-muted" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => onSelect(spot.id)}
          className="text-xs font-medium text-accent hover:underline"
        >
          {isSelected ? "Highlighted on map" : "Highlight on map"}
        </button>
      </div>
    </article>
  );
}
