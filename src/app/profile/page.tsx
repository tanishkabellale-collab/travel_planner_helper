import Link from "next/link";
import { Bookmark, Flag, User } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { FACT_KEY_MAP } from "@/lib/constants";
import { formatFactValue, formatShortDate } from "@/lib/utils";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-[560px] px-4 py-12">
        <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-8 text-center">
          <h1 className="font-heading text-[32px] font-bold text-[var(--maroon)]">
            Your profile
          </h1>
          <p className="mt-2 text-[16px] text-[var(--ink-muted)]">
            Sign in with email to see your saved places and submitted reports.
          </p>
          <Button asChild variant="primary" className="mt-5">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  const repo = getRepository();
  const [savedIds, myReports, allPlaces] = await Promise.all([
    repo.listSavedPlaceIds(user.id),
    repo.listReportsByUser(user.id),
    repo.listPlaces({ page: 1, limit: 50 }),
  ]);

  const savedPlaces = allPlaces.items.filter((p) => savedIds.includes(p.id));

  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border flex flex-wrap items-center justify-between gap-4 rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <User className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[32px] font-bold leading-tight text-[var(--maroon)]">
              {user.name}
            </h1>
            <p className="text-[15px] text-[var(--ink-muted)]">
              {user.email} · Role: <strong className="text-[var(--ink)]">{user.role}</strong>
              {user.isDemo ? " (Demo mode)" : ""}
            </p>
          </div>
        </div>
        {!user.isDemo ? <SignOutButton /> : null}
      </div>

      {/* Saved Places */}
      <section className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <h2 className="flex items-center gap-2 font-heading text-[26px] font-bold text-[var(--maroon)]">
          <Bookmark className="h-5 w-5" aria-hidden="true" />
          Saved places ({savedPlaces.length})
        </h2>
        {savedPlaces.length === 0 ? (
          <p className="mt-2 text-[15px] text-[var(--ink-muted)]">
            No saved places yet. Tap the heart on any card in Explore.
          </p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {savedPlaces.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/places/${p.id}`}
                  className="block rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] p-4 hover:bg-[#EFE0BF]"
                >
                  <p className="font-heading text-[22px] font-bold text-[var(--maroon)]">
                    {p.name}
                  </p>
                  <p className="text-[14px] text-[var(--ink-muted)]">
                    {p.address ?? p.city}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* My Reports */}
      <section className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <h2 className="flex items-center gap-2 font-heading text-[26px] font-bold text-[var(--maroon)]">
          <Flag className="h-5 w-5" aria-hidden="true" />
          My reports ({myReports.length})
        </h2>
        {myReports.length === 0 ? (
          <p className="mt-2 text-[15px] text-[var(--ink-muted)]">
            You have not submitted any reports yet.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {myReports.map((r) => {
              const meta = FACT_KEY_MAP.get(r.fact_key);
              return (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] p-4"
                >
                  <div>
                    <p className="font-semibold text-[var(--ink)]">
                      {r.place_name} · {meta?.label ?? r.fact_key}
                    </p>
                    <p className="text-[14px] text-[var(--ink-muted)]">
                      Reported value: {formatFactValue(r.value, meta?.unit)} ·{" "}
                      {formatShortDate(r.created_at)}
                    </p>
                  </div>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-[13px] font-semibold capitalize">
                    {r.status}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
