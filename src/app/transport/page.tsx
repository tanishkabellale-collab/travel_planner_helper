import { Bus, Plane } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function TransportPage() {
  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Bus className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Pune Local Transport
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Honest overview of city transit. Live schedules and fares are marked
              Unknown until officially integrated.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { title: "Pune Metro", body: "Check station lifts and accessibility directly before travelling. Live ticket prices: Unknown." },
          { title: "PMPML City Buses", body: "Confirm route numbers at the stop board or with staff. Live arrivals: Unknown." },
          { title: "Auto-rickshaws", body: "Ask to travel by the meter before boarding. Official latest tariff card: Unknown until RTO PDF is checked." },
          { title: "Pune Airport (PNQ)", body: "Use official prepaid counters inside arrivals or app-based cabs from the signed pickup lane." },
        ].map((card) => (
          <article key={card.title} className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5">
            <h2 className="font-heading text-[24px] font-bold text-[var(--maroon)]">{card.title}</h2>
            <p className="mt-2 text-[15px] text-[var(--ink)]">{card.body}</p>
          </article>
        ))}
      </div>

      <Button asChild variant="outline">
        <Link href="/transport/flights">
          <Plane className="h-4 w-4" aria-hidden="true" />
          Open Flights &amp; Baggage Checklist
        </Link>
      </Button>
    </div>
  );
}
