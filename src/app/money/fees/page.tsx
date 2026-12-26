import { Receipt } from "lucide-react";

const GUIDANCE = [
  {
    title: "UPI for travellers",
    body: "UPI is widely accepted across Pune shops and clinics. Foreign visitors should check official NPCI UPI One World eligibility rules before arrival.",
    status: "Fee/FX markup: Unknown (depends on provider)",
  },
  {
    title: "Cards & ATMs",
    body: "Always choose to be charged in INR (decline Dynamic Currency Conversion) and use ATMs attached to bank branches when possible.",
    status: "ATM withdrawal fee: Unknown (varies by bank & card)",
  },
  {
    title: "Scam & fraud reporting",
    body: "For suspected UPI or card fraud in India, immediately call the official Cyber Crime Helpline 1930 and alert your bank.",
    status: "Official helpline: 1930 (I4C / MHA)",
  },
];

export default function FeesPage() {
  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Receipt className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Fees, UPI, Cards &amp; Forex
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Plain-English payment guidance with no hidden sponsors or invented
              exchange rates.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {GUIDANCE.map((g) => (
          <article key={g.title} className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5">
            <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">{g.title}</h2>
            <p className="mt-2 text-[16px] text-[var(--ink)]">{g.body}</p>
            <p className="mt-2 text-[13px] font-semibold text-[var(--ink-muted)]">{g.status}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
