import { Shield } from "lucide-react";

export default function InsurancePage() {
  return (
    <div className="mx-auto max-w-[860px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Shield className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Travel Insurance Explainer
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Travelerly does not sell insurance or quote premiums. Use this
              checklist to verify your own policy before travel.
            </p>
          </div>
        </div>
      </div>

      <ul className="gold-ornament-border space-y-3 rounded-[16px] bg-[var(--card)] p-6 text-[16px]">
        <li>☐ Confirm whether hospitals near your route accept <strong>cashless claims</strong> or reimbursement only.</li>
        <li>☐ Check policy exclusions for trekking, high altitude, two-wheelers, or pre-existing conditions.</li>
        <li>☐ Save your insurer&apos;s 24×7 emergency assistance number offline.</li>
        <li>☐ Keep receipts, doctor prescriptions, and discharge summaries for any claim.</li>
      </ul>
    </div>
  );
}
