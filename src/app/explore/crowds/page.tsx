import { Users } from "lucide-react";

export default function CrowdsPage() {
  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-3">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Users className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Crowd Levels (Estimates)
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Live crowd sensors are not connected. Any future best-time notes
              will be clearly labelled as <strong>Estimates</strong> with check
              dates — never presented as live facts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
