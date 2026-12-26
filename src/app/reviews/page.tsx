import Link from "next/link";
import { MessageSquare, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ReviewsPage() {
  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <MessageSquare className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Community Reviews
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Separate local and tourist ratings with proof-of-stay status, kept
              distinct from verified place facts. Demo reviews are disabled until
              real stays are collected — we never invent ratings.
            </p>
          </div>
        </div>
      </div>

      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-3">
        <p className="text-[16px] text-[var(--ink)]">
          No published reviews yet. Every review requires abuse-reporting support
          and proof-of-stay labelling before going live.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="primary">
            <Link href="/explore">Explore verified places</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/feedback">
              <Flag className="h-4 w-4" aria-hidden="true" />
              Report abuse or send feedback
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
