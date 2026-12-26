import Link from "next/link";
import { Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TripCalendarPage() {
  return (
    <div className="mx-auto max-w-[820px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Calendar className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Trip Calendar
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Dates added in My Trips stay strictly private to your account.
            </p>
          </div>
        </div>
        <Button asChild variant="primary" className="mt-5">
          <Link href="/trips">Manage trips</Link>
        </Button>
      </div>
    </div>
  );
}
