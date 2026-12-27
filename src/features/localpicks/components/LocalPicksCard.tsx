"use client";

import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { LocalPicksScoreBreakdown } from "@/features/localpicks/components/LocalPicksScoreBreakdown";
import type {
  LocalPickEffectiveCrowd,
  LocalPickPublicExperience,
  LocalPickVerificationState,
} from "@/features/localpicks/types";

interface LocalPicksCardProps {
  experience: LocalPickPublicExperience;
  isSelected: boolean;
  isSaved: boolean;
  isSaveBusy: boolean;
  onSelect: (id: number) => void;
  onOpenDetail: (id: number) => void;
  onToggleSave: (id: number) => void;
}

const VERIFICATION_VARIANT: Record<LocalPickVerificationState, BadgeVariant> = {
  verified: "success",
  outdated: "danger",
  unverified: "muted",
};

const CROWD_VARIANT: Record<LocalPickEffectiveCrowd, BadgeVariant> = {
  low: "success",
  moderate: "amber",
  high: "coral",
  unknown: "muted",
};

export function LocalPicksCard({
  experience,
  isSelected,
  isSaved,
  isSaveBusy,
  onSelect,
  onOpenDetail,
  onToggleSave,
}: LocalPicksCardProps) {
  const crowdText =
    experience.crowdLevel === "unknown" ? "Crowd: Unknown" : `Crowd: ${experience.crowdLevel}`;

  return (
    <Card
      className={[
        "transition-colors",
        isSelected ? "border-accent ring-1 ring-accent/40" : undefined,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {experience.dataStatus === "verified" ? (
              <Badge variant="success">Official Source</Badge>
            ) : (
              <Badge variant={VERIFICATION_VARIANT[experience.verificationState]}>
                {experience.verificationLabel}
              </Badge>
            )}
            <Badge variant={CROWD_VARIANT[experience.crowdLevel]}>{crowdText}</Badge>
            {experience.sensitive ? <Badge variant="navy">Sensitive · Area Only</Badge> : null}
            {experience.isDemo || experience.isSynthetic ? (
              <Badge variant="muted">Synthetic Data</Badge>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onSelect(experience.id)}
            className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-navy-brand transition-colors hover:border-accent hover:text-accent tabular-nums"
            title="Highlight on map"
          >
            Score {experience.score.totalScore.toFixed(1)}
          </button>
        </div>

        <div className="pt-2">
          <p className="font-mono text-xs text-text-muted">
            {experience.category.name} · {experience.area}
            {experience.distanceKm !== null
              ? ` · ${experience.distanceKm.toFixed(1)} km`
              : " · Generalized area"}
          </p>
          <CardTitle className="mt-1">
            <button
              type="button"
              onClick={() => onSelect(experience.id)}
              className="text-left transition-colors hover:text-accent"
            >
              {experience.title}
            </button>
          </CardTitle>
        </div>

        <CardDescription>{experience.description}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-border-subtle bg-surface p-3 text-xs sm:grid-cols-4">
          <div className="min-w-0">
            <div className="text-text-muted">Cost (per person)</div>
            <div className="mt-0.5 font-mono font-semibold text-text-primary tabular-nums">
              {experience.costInr !== null ? `₹${experience.costInr}` : "Not published"}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-text-muted">Duration</div>
            <div className="mt-0.5 font-mono font-semibold text-text-primary tabular-nums">
              {experience.durationMin !== null ? `${experience.durationMin} min` : "Not listed"}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-text-muted">
              {experience.dataStatus === "verified" ? "Opening Hours" : "Capacity / Off-peak"}
            </div>
            <div className="mt-0.5 truncate font-medium text-text-primary">
              {experience.dataStatus === "verified"
                ? (experience.openingHours ?? "Check official source")
                : `${experience.capacity ? `Max ${experience.capacity}` : "Open"} · ${experience.offPeak || "Flex"}`}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-text-muted">Reviews</div>
            <div className="mt-0.5 font-medium text-text-primary tabular-nums">
              {experience.reviewSummary.totalCount === 0
                ? "No community reviews yet."
                : `${experience.reviewSummary.averageRating ?? "—"}/5 (${experience.reviewSummary.localCount} local / ${experience.reviewSummary.totalCount})`}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {experience.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-md border border-border-subtle bg-surface-muted px-2 py-0.5 text-xs text-text-muted"
            >
              #{tag.name}
            </span>
          ))}
        </div>

        {experience.crowdObservedAt ? (
          <p className="font-mono text-[11px] text-text-muted">
            Crowd observed: {experience.crowdObservedAt.slice(0, 16).replace("T", " ")} UTC
          </p>
        ) : null}

        <LocalPicksScoreBreakdown score={experience.score} reason={experience.reason} compact />
      </CardContent>

      <CardFooter>
        <div className="min-w-0 text-xs text-text-muted">
          {experience.dataStatus === "verified" && experience.sourceUrl ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <a
                href={experience.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-accent hover:underline"
              >
                {experience.sourceName ?? "Official source"}
              </a>
              {experience.verifiedAt ? (
                <span className="font-mono text-[11px]">
                  · Verified {experience.verifiedAt.slice(0, 10)}
                </span>
              ) : null}
            </div>
          ) : (
            <>
              <span className="font-medium text-text-primary">{experience.host.displayName}</span> ·{" "}
              <span className="truncate">{experience.costIncludes}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={isSaved ? "secondary" : "outline"}
            size="sm"
            isLoading={isSaveBusy}
            onClick={() => onToggleSave(experience.id)}
          >
            {isSaved ? "Saved" : "Save pick"}
          </Button>
          <Button variant="primary" size="sm" onClick={() => onOpenDetail(experience.id)}>
            Score & Details
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
