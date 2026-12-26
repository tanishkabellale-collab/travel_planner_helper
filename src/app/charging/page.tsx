import Link from "next/link";
import { Zap, Flag } from "lucide-react";
import { getRepository } from "@/lib/db/repository";
import { formatFactValue, formatShortDate } from "@/lib/utils";
import { StatusBadge, DemoBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ChargingPage() {
  const repo = getRepository();
  const res = await repo.listPlaces({ type: "charging", page: 1, limit: 50 });

  return (
    <div className="mx-auto max-w-[1060px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Zap className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold leading-tight text-[var(--maroon)]">
              Phone Charging Points (Pune)
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Device charging stations only (not EV car chargers). Socket facts
              auto-flag as stale after 30 days.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {res.items.map((place) => {
          const socket = place.facts.find((f) => f.key === "socket_type");
          const count = place.facts.find((f) => f.key === "count");
          const working = place.facts.find((f) => f.key === "working");

          return (
            <article
              key={place.id}
              className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 space-y-3"
            >
              <div className="flex flex-wrap gap-2">
                {place.is_demo ? <DemoBadge /> : null}
                <StatusBadge status={place.overall_status} />
              </div>
              <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
                {place.name}
              </h2>
              <p className="text-[14px] text-[var(--ink-muted)]">
                {place.address ?? place.city}
              </p>

              <dl className="grid grid-cols-3 gap-2 text-[14px]">
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Socket</dt>
                  <dd className="font-bold">
                    {socket ? formatFactValue(socket.value) : "Unknown"}
                  </dd>
                </div>
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Total</dt>
                  <dd className="font-bold tabular-nums">
                    {count ? formatFactValue(count.value, count.unit) : "Unknown"}
                  </dd>
                </div>
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Working</dt>
                  <dd className="font-bold tabular-nums">
                    {working ? formatFactValue(working.value, working.unit) : "Unknown"}
                  </dd>
                </div>
              </dl>

              <p className="text-[13px] text-[var(--ink-muted)]">
                Checked: {formatShortDate(working?.checked_at ?? socket?.checked_at)}
              </p>

              <div className="flex flex-wrap gap-2">
                <Button asChild variant="primary" size="sm">
                  <Link href={`/places/${place.id}`}>View details</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/report?place=${place.id}`}>
                    <Flag className="h-4 w-4" aria-hidden="true" />
                    Quick report plugs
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
