import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, PhoneCall } from "lucide-react";
import { EMERGENCY_HELPLINES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Emergency Helplines — India",
  description:
    "Tap-to-call emergency numbers for India: 112 National Emergency, 181 Women Helpline, 1363 Tourist Helpline, 139 Railway Helpline.",
};

// Static page: no login, no map, no animation, large high-contrast call targets.
export default function EmergencyPage() {
  return (
    <div className="mx-auto max-w-[680px] px-4 py-6 sm:py-10">
      <Link
        href="/explore"
        className="mb-6 inline-flex min-h-[44px] items-center gap-2 text-[16px] font-semibold text-[#6B1420] underline underline-offset-2"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        Back to Travelerly
      </Link>

      <header className="mb-6">
        <h1 className="font-heading text-[36px] font-bold leading-tight text-[#6B1420]">
          Emergency Helplines (India)
        </h1>
        <p className="mt-2 text-[17px] text-[#2B1A14]">
          Tap a number to dial immediately. No sign-in required.
        </p>
      </header>

      <ul className="space-y-4">
        {EMERGENCY_HELPLINES.map((line) => (
          <li key={line.number}>
            <a
              href={`tel:${line.number}`}
              className="flex min-h-[88px] w-full items-center justify-between gap-4 rounded-[16px] border-2 border-[#6B1420] bg-[#FFF8EA] px-5 py-4 text-[#2B1A14]"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-semibold uppercase tracking-wide text-[#624B41]">
                  {line.category}
                </p>
                <p className="mt-0.5 text-[22px] font-bold leading-tight text-[#2B1A14]">
                  {line.label}
                </p>
                <p className="mt-1 text-[15px] text-[#624B41]">
                  {line.subtitle}
                </p>
              </div>
              <span className="flex shrink-0 items-center gap-2 rounded-[12px] bg-[#6B1420] px-4 py-3 text-[24px] font-bold text-[#FFF8EA] tabular-nums">
                <PhoneCall className="h-6 w-6" aria-hidden="true" />
                {line.number}
              </span>
            </a>
          </li>
        ))}
      </ul>

      <footer className="mt-8 rounded-[12px] border border-[#DDC08A] bg-[#FFF8EA] p-4 text-[15px] text-[#2B1A14]">
        <p>
          <strong>Stay safe note:</strong> If you cannot speak, call{" "}
          <strong>112</strong> and keep the line open where possible. This page
          does not track your location or load maps.
        </p>
      </footer>
    </div>
  );
}
