"use client";

import { type ReactNode, useState } from "react";
import { Badge } from "@/components/ui/Badge";

interface DemoSimulatorDisclosureProps {
  title: string;
  description: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

/**
 * Collapsible disclosure keeping simulated/demo tools strictly separated from
 * official-first primary views. Disabled/collapsed by default.
 */
export function DemoSimulatorDisclosure({
  title,
  description,
  defaultOpen = false,
  children,
}: DemoSimulatorDisclosureProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-2xl border border-dashed border-border-subtle bg-surface-elevated">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-surface sm:px-6"
      >
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="amber">Demo Simulator</Badge>
            <span className="text-xs font-medium text-text-muted">
              Optional · Simulated sample data only
            </span>
          </div>
          <h2 className="text-base font-bold text-text-primary">{title}</h2>
          <p className="text-xs leading-relaxed text-text-muted">{description}</p>
        </div>
        <span className="shrink-0 rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-semibold text-text-primary">
          {isOpen ? "Hide simulator −" : "Open simulator +"}
        </span>
      </button>

      {isOpen ? (
        <div className="space-y-6 border-t border-border-subtle p-4 sm:p-6">{children}</div>
      ) : null}
    </section>
  );
}
