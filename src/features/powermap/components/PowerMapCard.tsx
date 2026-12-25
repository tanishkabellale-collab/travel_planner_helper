import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { getDirectionsUrl, getStatusMeta } from "@/features/powermap/lib/powermap-service";
import type { PowerMapLocation } from "@/features/powermap/types";

interface PowerMapCardProps {
  spot: PowerMapLocation;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

function formatDistanceLabel(distanceMeters: number): string {
  if (distanceMeters < 1000) {
    return `${distanceMeters} m away`;
  }
  return `${(distanceMeters / 1000).toFixed(1)} km away`;
}

export function PowerMapCard({ spot, isSelected, onSelect }: PowerMapCardProps) {
  const statusMeta = getStatusMeta(spot.reportedStatus);
  const directionsUrl = getDirectionsUrl(spot.coordinates.lat, spot.coordinates.lng);

  return (
    <article
      id={`powermap-card-${spot.id}`}
      className={[
        "rounded-2xl border bg-surface-elevated p-5 transition-colors",
        isSelected ? "border-accent ring-2 ring-accent/20" : "border-border-subtle",
      ].join(" ")}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="navy">{spot.category}</Badge>
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          <Badge variant={spot.accessType === "free" ? "accent" : "neutral"}>
            {spot.accessType === "free" ? "Free Access" : "Paid Access"}
          </Badge>
          {typeof spot.distanceMeters === "number" ? (
            <Badge variant="accent">{formatDistanceLabel(spot.distanceMeters)}</Badge>
          ) : null}
        </div>

        <Badge variant="amber">{spot.isDemo ? "Demo Data" : spot.provenance}</Badge>
      </div>

      <div className="mt-3">
        <button
          type="button"
          onClick={() => onSelect(spot.id)}
          aria-pressed={isSelected}
          className="text-left text-base font-semibold tracking-tight text-navy-brand hover:text-accent"
        >
          {spot.name}
        </button>
        <p className="mt-1 text-xs font-medium text-text-muted">
          {spot.area} · {spot.address}
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-border-subtle bg-surface p-3.5 text-xs sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Socket Types</dt>
          <dd className="mt-0.5 font-medium text-text-primary">
            {spot.socketTypes.length > 0 ? spot.socketTypes.join(", ") : "Standard AC"}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">USB Ports</dt>
          <dd className="mt-0.5 font-medium text-text-primary">
            {[
              spot.usbCAvailable ? "USB-C" : null,
              spot.usbAAvailable ? "USB-A" : null,
              spot.fastChargingAvailable ? "Fast PD" : null,
            ]
              .filter(Boolean)
              .join(" · ") || "AC outlets only"}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Hours</dt>
          <dd className="mt-0.5 font-medium text-text-primary">{spot.operatingHours}</dd>
        </div>

        <div className="min-w-0">
          <dt className="font-mono text-[11px] text-text-muted">Last Reported</dt>
          <dd className="mt-0.5 font-mono font-medium text-text-primary">{spot.lastReportedAt}</dd>
        </div>

        <div className="min-w-0 sm:col-span-2">
          <dt className="font-mono text-[11px] text-text-muted">Access Notes</dt>
          <dd className="mt-0.5 text-text-primary">{spot.accessRestrictions}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <LinkButton href={`/features/powermap/${spot.slug}`} variant="primary" size="sm">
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
