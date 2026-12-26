import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[560px] px-4 py-16 text-center">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-8">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--cream)] text-[var(--maroon)]">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
          Page not found
        </h1>
        <p className="mt-2 text-[16px] text-[var(--ink-muted)]">
          We could not find that page. Head back to Explore Pune or check
          Emergency helplines.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary">
            <Link href="/explore">Explore Pune</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/emergency">Emergency (112)</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
