import { FileText, ExternalLink } from "lucide-react";

export default function DocumentsPage() {
  return (
    <div className="mx-auto max-w-[860px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Visas, Permits &amp; Documents Checklist
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              We do not store passport scans in Demo Mode. Always confirm visa
              eligibility and fees only on official government portals.
            </p>
          </div>
        </div>
      </div>

      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-3">
        <h2 className="font-heading text-[24px] font-bold text-[var(--maroon)]">Official links</h2>
        <ul className="space-y-2 text-[15px]">
          <li>
            <a
              href="https://indianvisaonline.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--maroon)] underline"
            >
              Government of India — Official Visa Portal
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <span className="block text-[13px] text-[var(--ink-muted)]">
              Current fees and processing times: check portal directly (not hardcoded here).
            </span>
          </li>
        </ul>
      </div>

      <ul className="gold-ornament-border space-y-2 rounded-[16px] bg-[var(--card)] p-6 text-[16px]">
        <li>☐ Valid government photo ID (interstate) or passport &amp; visa (foreign visitors)</li>
        <li>☐ Offline copy of hotel/host address and emergency contact numbers</li>
        <li>☐ Prescription notes (generic drug names) if carrying regular medication</li>
      </ul>
    </div>
  );
}
