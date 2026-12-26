import { Badge } from "@/components/ui/Badge";
import type { LocalPickScoreBreakdown } from "@/features/localpicks/types";

interface LocalPicksScoreBreakdownProps {
  score: LocalPickScoreBreakdown;
  reason: string;
  compact?: boolean;
}

interface FactorRow {
  label: string;
  weight: string;
  value: number | null;
}

export function LocalPicksScoreBreakdown({
  score,
  reason,
  compact = false,
}: LocalPicksScoreBreakdownProps) {
  const factors: FactorRow[] = [
    { label: "Authenticity proxy", weight: "25%", value: score.authenticity },
    { label: "Interest match", weight: "25%", value: score.interestMatch },
    { label: "Crowd preference", weight: "15%", value: score.crowdScore },
    { label: "Host credibility", weight: "15%", value: score.hostCredibility },
    { label: "Budget match", weight: "10%", value: score.budgetMatch },
    { label: "Distance", weight: "10%", value: score.distanceScore },
  ];

  return (
    <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            Score Breakdown
          </p>
          <p className="mt-1 text-xs leading-relaxed text-text-primary">{reason}</p>
        </div>
        <div className="flex items-center gap-2">
          {score.crowdRenormalized ? <Badge variant="amber">Renormalized (/ 0.85)</Badge> : null}
          <span className="rounded-lg bg-navy-brand px-3 py-1 font-mono text-sm font-bold text-white tabular-nums">
            {score.totalScore.toFixed(1)}
          </span>
        </div>
      </div>

      {!compact ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {factors.map((factor) => (
            <div key={factor.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-text-primary">
                  {factor.label}{" "}
                  <span className="font-mono text-text-muted">({factor.weight})</span>
                </span>
                <span className="shrink-0 font-mono font-semibold text-text-primary tabular-nums">
                  {factor.value === null ? "Unknown" : factor.value.toFixed(0)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-border-subtle">
                <div
                  className={
                    factor.value === null
                      ? "h-full w-0 bg-text-muted"
                      : "h-full rounded-full bg-accent transition-all"
                  }
                  style={{ width: `${factor.value === null ? 0 : Math.min(100, factor.value)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <p className="text-[11px] leading-relaxed text-text-muted">{score.disclaimer}</p>
    </div>
  );
}
