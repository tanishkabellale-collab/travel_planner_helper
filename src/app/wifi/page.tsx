import Link from "next/link";
import { Wifi, Flag } from "lucide-react";
import { getRepository } from "@/lib/db/repository";
import { formatFactValue, formatShortDate } from "@/lib/utils";
import { StatusBadge, DemoBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function WifiPage() {
  const repo = getRepository();
  const res = await repo.listPlaces({ type: "wifi", page: 1, limit: 50 });

  return (
    <div className="mx-auto max-w-[1060px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Wifi className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold leading-tight text-[var(--maroon)]">
              WiFi Finder (Pune)
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Checked speeds, sign-in method, and free/paid status. WiFi facts
              auto-flag as stale after 30 days.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {res.items.map((place) => {
          const speed = place.facts.find((f) => f.key === "download_mbps");
          const signIn = place.facts.find((f) => f.key === "sign_in");
          const paid = place.facts.find((f) => f.key === "paid");

          return (
            <article
              key={place.id}
              className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 space-y-3"
            >
              <div className="flex flex-wrap gap-2">
                {place.is_demo ? <DemoBadge /> : null}
                <StatusBadge status={speed?.status ?? "unknown"} />
              </div>
              <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
                {place.name}
              </h2>
              <p className="text-[14px] text-[var(--ink-muted)]">
                {place.address ?? place.city}
              </p>

              <dl className="grid grid-cols-3 gap-2 text-[14px]">
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Speed</dt>
                  <dd className="font-bold tabular-nums">
                    {speed ? formatFactValue(speed.value, speed.unit) : "Unknown"}
                  </dd>
                </div>
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Paid?</dt>
                  <dd className="font-bold">
                    {paid ? formatFactValue(paid.value) : "Unknown"}
                  </dd>
                </div>
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Sign-in</dt>
                  <dd className="font-semibold truncate">
                    {signIn ? formatFactValue(signIn.value) : "Unknown"}
                  </dd>
                </div>
              </dl>

              <p className="text-[13px] text-[var(--ink-muted)]">
                Checked: {formatShortDate(speed?.checked_at)}
              </p>

              <div className="flex flex-wrap gap-2">
                <Button asChild variant="primary" size="sm">
                  <Link href={`/places/${place.id}`}>View details</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/report?place=${place.id}`}>
                    <Flag className="h-4 w-4" aria-hidden="true" />
                    Quick report speed
                  </Link>
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
