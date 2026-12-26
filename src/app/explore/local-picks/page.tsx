import Link from "next/link";
import { Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LocalPicksPage() {
  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-3">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Local Picks
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Curated recommendations by verified local hosts. No paid sponsors
              and no invented picks are listed yet.
            </p>
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <Button asChild variant="primary">
            <Link href="/explore">Browse Pune places</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/explore/crowds">
              <Users className="h-4 w-4" aria-hidden="true" />
              Crowd estimates
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
