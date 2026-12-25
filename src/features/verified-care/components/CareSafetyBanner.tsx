import { Badge } from "@/components/ui/Badge";

interface CareSafetyBannerProps {
  demoAnchorDate: string;
  timezone: string;
}

export function CareSafetyBanner({ demoAnchorDate, timezone }: CareSafetyBannerProps) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      <div
        role="note"
        aria-label="Medical discovery and emergency disclaimer"
        className="rounded-2xl border border-danger/30 bg-danger-soft/70 p-4 text-xs text-text-primary lg:col-span-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="danger">Discovery Only · Not Medical Advice</Badge>
          <span className="font-mono text-[11px] font-semibold text-danger">
            Emergency: Call 112 / 108 (India)
          </span>
        </div>
        <p className="mt-2 leading-relaxed text-text-primary">
          Verified Care Finder helps travelers compare provider listings and estimated costs. It
          does not diagnose conditions, recommend treatments, create real bookings, or verify
          clinical quality. In an emergency, contact local emergency services immediately.
        </p>
      </div>

      <div
        role="note"
        aria-label="Simulated dataset disclosure"
        className="rounded-2xl border border-amber/40 bg-amber-soft/70 p-4 text-xs text-text-primary lg:col-span-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="amber">Simulated Data</Badge>
          <span className="font-mono text-[11px] text-text-muted">
            Demo date: {demoAnchorDate} ({timezone})
          </span>
        </div>
        <p className="mt-2 leading-relaxed text-text-primary">
          Profiles, clinics, credential checks, fees, reviews, and slots are synthetic Pune demo
          records. Do not use this prototype as live clinical directory data; no precise location or
          medical history is collected by default.
        </p>
      </div>
    </div>
  );
}
