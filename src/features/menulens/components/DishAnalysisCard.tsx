"use client";

import { useState } from "react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { formatMenuPriceInr } from "@/features/menulens/lib/menulens-pricing";
import { translateWithCuratedGlossary } from "@/features/menulens/lib/menulens-translate";
import type {
  DishEvaluationResult,
  EvaluationStatus,
  EvidenceSource,
  MenuItemInput,
  MenuMatchStatus,
  MenuTranslationResult,
  RuleFinding,
  TranslationLanguage,
} from "@/features/menulens/types";
import type { ApiResponse } from "@/types";

const STATUS_BADGE_MAP: Record<EvaluationStatus, BadgeVariant> = {
  Warning: "danger",
  Confirm: "amber",
  Likely: "success",
  Unknown: "muted",
};

const MATCH_BADGE_MAP: Record<MenuMatchStatus, BadgeVariant> = {
  confirmed: "navy",
  uncertain: "amber",
  unmatched: "muted",
};

const EVIDENCE_LABELS: Record<EvidenceSource, { label: string; variant: BadgeVariant }> = {
  stated_on_menu: { label: "Stated on menu", variant: "navy" },
  typical_recipe: { label: "Typical recipe (not proof)", variant: "amber" },
  unknown: { label: "Unknown / cross-contact", variant: "muted" },
};

interface DishAnalysisCardProps {
  item: MenuItemInput;
  evaluation: DishEvaluationResult;
  displayLanguage: TranslationLanguage;
  isOffline: boolean;
  isTranslateConfigured: boolean;
}

export function DishAnalysisCard({
  item,
  evaluation,
  displayLanguage,
  isOffline,
  isTranslateConfigured,
}: DishAnalysisCardProps) {
  const [showEvidence, setShowEvidence] = useState(evaluation.overallStatus !== "Likely");
  const [translation, setTranslation] = useState<MenuTranslationResult | null>(null);
  const [translating, setTranslating] = useState(false);

  const statedFindings = evaluation.findings.filter((f) => f.source === "stated_on_menu");
  const typicalFindings = evaluation.findings.filter((f) => f.source === "typical_recipe");
  const unknownFindings = evaluation.findings.filter((f) => f.source === "unknown");

  async function handleTranslateDescription() {
    const textToTranslate = [item.originalName, item.description].filter(Boolean).join(" — ");
    if (!textToTranslate) return;

    if (isOffline || !isTranslateConfigured) {
      setTranslation(translateWithCuratedGlossary(textToTranslate, displayLanguage));
      return;
    }

    setTranslating(true);
    try {
      const response = await fetch("/api/menulens/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToTranslate,
          targetLanguage: displayLanguage,
          sourceLanguage: item.menuLanguage,
        }),
      });
      const payload = (await response.json()) as ApiResponse<MenuTranslationResult>;
      if (response.ok && payload.ok) {
        setTranslation(payload.data);
      } else {
        setTranslation(translateWithCuratedGlossary(textToTranslate, displayLanguage));
      }
    } catch {
      setTranslation(translateWithCuratedGlossary(textToTranslate, displayLanguage));
    } finally {
      setTranslating(false);
    }
  }

  function renderFindingList(list: readonly RuleFinding[], source: EvidenceSource) {
    if (list.length === 0) return null;
    const sourceMeta = EVIDENCE_LABELS[source];
    return (
      <div className="space-y-1.5 rounded-xl border border-border-subtle bg-surface p-3">
        <Badge variant={sourceMeta.variant}>{sourceMeta.label}</Badge>
        <ul className="space-y-1.5 text-xs">
          {list.map((finding) => (
            <li key={finding.id} className="space-y-0.5 border-l-2 border-border-subtle pl-2.5">
              <p className="font-medium text-text-primary">
                <span className="font-mono font-semibold text-navy-brand">[{finding.status}]</span>{" "}
                {finding.summary}
              </p>
              <p className="font-mono text-[11px] text-text-muted">
                Supporting text: {finding.supportingText}
              </p>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <article className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={STATUS_BADGE_MAP[evaluation.overallStatus]}>
            Status: {evaluation.overallStatus}
          </Badge>
          <Badge variant={MATCH_BADGE_MAP[evaluation.matchStatus]}>
            Match: {evaluation.matchStatus}
          </Badge>
          <Badge variant="amber">Fictional Demo</Badge>
        </div>

        <span className="font-mono text-sm font-bold tabular-nums text-navy-brand">
          {formatMenuPriceInr(evaluation.priceInr)}
        </span>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-navy-brand sm:text-lg">
            {evaluation.originalName}
            {evaluation.translatedName && evaluation.translatedName !== evaluation.originalName ? (
              <span className="font-normal text-text-muted"> → {evaluation.translatedName}</span>
            ) : null}
          </h3>
          {evaluation.matchedDish ? (
            <p className="mt-0.5 text-xs text-text-muted">
              {evaluation.matchedDish.region} · {evaluation.matchedDish.description}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-text-muted">
              No curated dish profile matched (illustrative recipe unavailable).
            </p>
          )}
        </div>

        <span className="rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 font-mono text-[11px] text-text-muted">
          Lang: {item.menuLanguage.toUpperCase()}
        </span>
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface p-3 text-xs">
        <span className="font-mono text-[11px] font-semibold uppercase text-text-muted">
          Stated Menu Description:
        </span>{" "}
        {item.description ? (
          <span className="text-text-primary">{item.description}</span>
        ) : (
          <span className="italic text-text-muted">
            None stated on menu (names-only listing — illustrative recipe and unknown cross-contact
            rules apply).
          </span>
        )}
      </div>

      <dl className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-3">
        <div className="rounded-xl border border-border-subtle bg-surface p-3">
          <dt className="font-mono text-[11px] text-text-muted">Spice Estimate</dt>
          <dd className="mt-0.5 font-semibold capitalize text-navy-brand">
            {evaluation.spiceEstimate.level ?? "Unknown"}
          </dd>
          <dd className="mt-0.5 text-[11px] text-text-muted">{evaluation.spiceEstimate.note}</dd>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-3">
          <dt className="font-mono text-[11px] text-text-muted">Halal Statement</dt>
          <dd className="mt-0.5 font-semibold text-navy-brand">{evaluation.halal.status}</dd>
          <dd className="mt-0.5 text-[11px] text-text-muted">{evaluation.halal.message}</dd>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-3">
          <dt className="font-mono text-[11px] text-text-muted">Active Rule Outcomes</dt>
          <dd className="mt-1 flex flex-wrap gap-1">
            {evaluation.dietaryStatus.vegetarian ? (
              <Badge variant={STATUS_BADGE_MAP[evaluation.dietaryStatus.vegetarian]}>
                Veg: {evaluation.dietaryStatus.vegetarian}
              </Badge>
            ) : null}
            {evaluation.dietaryStatus.vegan ? (
              <Badge variant={STATUS_BADGE_MAP[evaluation.dietaryStatus.vegan]}>
                Vegan: {evaluation.dietaryStatus.vegan}
              </Badge>
            ) : null}
            {evaluation.dietaryStatus.jain ? (
              <Badge variant={STATUS_BADGE_MAP[evaluation.dietaryStatus.jain]}>
                Jain: {evaluation.dietaryStatus.jain}
              </Badge>
            ) : null}
            {Object.entries(evaluation.allergenStatuses).map(([code, status]) => (
              <Badge key={code} variant={STATUS_BADGE_MAP[status]}>
                {code.replaceAll("_", " ")}: {status}
              </Badge>
            ))}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowEvidence((prev) => !prev)}
            aria-expanded={showEvidence}
            className="font-semibold text-navy-brand underline decoration-border-subtle underline-offset-4 hover:text-accent"
          >
            {showEvidence
              ? `Hide Evidence Breakdown (${evaluation.findings.length})`
              : `Inspect Evidence Breakdown (${evaluation.findings.length})`}
          </button>

          <button
            type="button"
            disabled={translating}
            onClick={() => void handleTranslateDescription()}
            className="font-semibold text-accent hover:underline disabled:opacity-60"
          >
            {translating ? "Translating..." : `Translate Terms (${displayLanguage.toUpperCase()})`}
          </button>
        </div>

        <span className="text-[11px] text-text-muted">Not allergen-safe · Confirm with staff</span>
      </div>

      {translation ? (
        <div className="rounded-xl border border-amber/40 bg-amber-soft/60 p-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={translation.isCurated ? "navy" : "amber"}>
              Source: {translation.source}
            </Badge>
            <Badge variant="muted">{translation.reviewStatus}</Badge>
          </div>
          <p className="mt-1.5 font-medium text-navy-brand">
            {translation.translatedText ??
              "No translation available — show original text to staff."}
          </p>
          <p className="mt-1 text-[11px] text-text-muted">{translation.disclaimer}</p>
        </div>
      ) : null}

      {showEvidence ? (
        <div className="space-y-2.5">
          {renderFindingList(statedFindings, "stated_on_menu")}
          {renderFindingList(typicalFindings, "typical_recipe")}
          {renderFindingList(unknownFindings, "unknown")}
          <p className="text-[11px] text-text-muted">
            {evaluation.allergenSafetyNotice} {evaluation.fssaiReferenceDisclaimer}
          </p>
        </div>
      ) : null}
    </article>
  );
}
