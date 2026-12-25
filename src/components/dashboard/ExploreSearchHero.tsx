"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { SearchIcon } from "@/components/ui/Icons";

interface ExploreSearchHeroProps {
  userEmail: string | null;
}

const QUICK_PROMPTS = [
  { label: "Airport WiFi", href: "/connectivity?q=airport" },
  { label: "Koregaon Park", href: "/connectivity?q=Koregaon%20Park" },
  { label: "eSIM options", href: "/connectivity?type=esim" },
  { label: "Offline tips", href: "/connectivity?type=offline" },
] as const;

export function ExploreSearchHero({ userEmail }: ExploreSearchHeroProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/connectivity?q=${encodeURIComponent(trimmed)}` : "/connectivity");
  }

  return (
    <section className="rounded-2xl border border-border-subtle bg-surface-elevated p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs font-medium uppercase tracking-wider text-accent">
          Safar Go · Explore
        </p>
        <Badge variant={userEmail ? "accent" : "navy"}>
          {userEmail ? `Signed in · ${userEmail}` : "Pune Demo Workspace"}
        </Badge>
      </div>

      <h1 className="mt-3 max-w-2xl text-2xl font-bold tracking-tight text-navy-brand sm:text-4xl">
        What do you need right now?
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted sm:text-base">
        Find trusted local help, services and experiences around you.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="explore-search" className="sr-only">
            Search a place, service or problem
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            id="explore-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a place, service or problem..."
            className="w-full rounded-xl border border-border-subtle bg-surface py-3 pr-4 pl-11 text-sm text-text-primary placeholder:text-text-muted/80"
          />
        </div>

        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          Find Help
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-text-muted">Quick search:</span>
        {QUICK_PROMPTS.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-medium text-text-primary transition-colors hover:bg-surface-muted"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
