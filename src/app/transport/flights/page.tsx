import { Plane } from "lucide-react";

export default function FlightsPage() {
  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Plane className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Flights &amp; Baggage Checklist
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Manual checklist only. No live flight API is connected (Amadeus
              self-service closed July 2026). Always verify exact baggage limits
              on your airline ticket.
            </p>
          </div>
        </div>
      </div>

      <ul className="gold-ornament-border space-y-3 rounded-[16px] bg-[var(--card)] p-6 text-[16px]">
        <li>☐ Confirm cabin &amp; check-in weight limit on your airline booking confirmation (varies by fare).</li>
        <li>☐ Carry power banks and lithium batteries in <strong>cabin baggage only</strong> (never checked bags).</li>
        <li>☐ Keep printed or offline copies of photo ID / passport and boarding pass.</li>
        <li>☐ For medical devices or wheelchair assistance, notify your airline before departure.</li>
      </ul>
    </div>
  );
}
