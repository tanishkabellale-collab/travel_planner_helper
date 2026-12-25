"use client";

import Link from "next/link";
import { NavLinks } from "@/components/layout/NavLinks";

export function SidebarNav() {
  return (
    <aside
      aria-label="Primary sidebar navigation"
      className="hidden border-r border-border-subtle bg-surface-elevated lg:flex lg:w-64 lg:shrink-0 lg:flex-col"
    >
      <div className="flex h-16 items-center gap-3 border-b border-border-subtle px-6">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-brand font-mono text-xs font-semibold text-white"
          >
            TH
          </span>
          <span className="truncate text-sm font-semibold tracking-tight text-navy-brand">
            Traveler Helper
          </span>
        </Link>
      </div>

      <nav aria-label="Platform modules" className="flex-1 overflow-y-auto px-4 py-6">
        <p className="mb-3 px-3 font-mono text-xs font-medium uppercase tracking-wider text-text-muted">
          Workspace
        </p>
        <NavLinks />
      </nav>

      <div className="border-t border-border-subtle p-4">
        <div className="rounded-xl border border-border-subtle bg-surface p-3">
          <p className="font-mono text-xs font-medium text-accent">Phase 0 · Foundation</p>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            Core layout, error handling, and Supabase Auth active.
          </p>
        </div>
      </div>
    </aside>
  );
}
