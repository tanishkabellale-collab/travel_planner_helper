"use client";

import { useState } from "react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import type { StaffPhraseEntry, StaffPhraseReviewStatus } from "@/features/menulens/types";

const REVIEW_BADGE_MAP: Record<
  StaffPhraseReviewStatus,
  { label: string; variant: BadgeVariant; note: string }
> = {
  pending: {
    label: "Pending native review",
    variant: "amber",
    note: "Draft Hindi/Marathi translation — native-speaker review is pending.",
  },
  approved: {
    label: "Native review approved",
    variant: "success",
    note: "Reviewed by a native speaker.",
  },
  rejected: {
    label: "Rejected draft",
    variant: "danger",
    note: "Flagged for correction; do not rely on this phrasing.",
  },
};

interface StaffPhraseCardProps {
  phrase: StaffPhraseEntry;
}

export function StaffPhraseCard({ phrase }: StaffPhraseCardProps) {
  const [copied, setCopied] = useState(false);
  const reviewMeta = REVIEW_BADGE_MAP[phrase.reviewStatus] ?? REVIEW_BADGE_MAP.pending;

  async function handleCopy() {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(`${phrase.english}\n${phrase.hindi}\n${phrase.marathi}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="space-y-3 rounded-2xl border border-border-subtle bg-surface-elevated p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant={reviewMeta.variant}>{reviewMeta.label}</Badge>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy-brand transition-colors hover:bg-surface-muted"
        >
          {copied ? "Copied" : "Copy 3 languages"}
        </button>
      </div>

      <p className="text-sm font-semibold text-navy-brand">{phrase.english}</p>

      <dl className="grid grid-cols-1 gap-2 rounded-xl border border-border-subtle bg-surface p-3 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="font-mono text-[10px] uppercase text-text-muted">Hindi</dt>
          <dd className="mt-0.5 text-sm font-medium text-text-primary">{phrase.hindi}</dd>
        </div>
        <div className="min-w-0">
          <dt className="font-mono text-[10px] uppercase text-text-muted">Marathi</dt>
          <dd className="mt-0.5 text-sm font-medium text-text-primary">{phrase.marathi}</dd>
        </div>
      </dl>

      <p className="text-[11px] text-text-muted">{reviewMeta.note}</p>
    </article>
  );
}

interface StaffQuestionListProps {
  phrases: readonly StaffPhraseEntry[];
  title?: string;
}

export function StaffQuestionList({
  phrases,
  title = "Questions to Ask Restaurant Staff",
}: StaffQuestionListProps) {
  const hasPending = phrases.some((p) => p.reviewStatus === "pending");

  return (
    <section aria-labelledby="menulens-staff-phrases-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="menulens-staff-phrases-heading" className="text-sm font-bold text-navy-brand">
            {title} ({phrases.length})
          </h3>
          {hasPending ? (
            <p className="text-xs text-text-muted">
              Translations marked <strong className="text-navy-brand">Pending native review</strong>{" "}
              await native Hindi/Marathi verification before production sign-off.
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {phrases.map((phrase) => (
          <StaffPhraseCard key={phrase.id} phrase={phrase} />
        ))}
      </div>
    </section>
  );
}
