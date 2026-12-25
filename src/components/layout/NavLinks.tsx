"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { ModuleIcon } from "@/components/ui/Icons";
import { NAV_ITEMS } from "@/lib/navigation";

interface NavLinksProps {
  onNavigate?: () => void;
}

export function NavLinks({ onNavigate }: NavLinksProps) {
  const pathname = usePathname();

  return (
    <ul className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const isCurrent = item.href !== null && pathname === item.href;

        if (item.href !== null) {
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={isCurrent ? "page" : undefined}
                className={[
                  "flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isCurrent
                    ? "bg-accent-soft text-accent"
                    : "text-text-primary hover:bg-surface-muted",
                ].join(" ")}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <ModuleIcon id={item.id} className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.shortLabel}</span>
                </span>
                <Badge variant="accent">Active</Badge>
              </Link>
            </li>
          );
        }

        return (
          <li key={item.id}>
            <div
              aria-disabled="true"
              title={`${item.label} — scheduled (${item.plannedHref})`}
              className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-text-muted"
            >
              <span className="flex min-w-0 items-center gap-3">
                <ModuleIcon id={item.id} className="h-4 w-4 shrink-0 opacity-75" />
                <span className="truncate">{item.shortLabel}</span>
              </span>
              <Badge variant="muted">Coming Soon</Badge>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
