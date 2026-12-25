"use client";

import { type ReactNode, useState } from "react";
import { MobileNav } from "@/components/layout/MobileNav";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { SiteHeader } from "@/components/layout/SiteHeader";

interface AppShellProps {
  userEmail: string | null;
  isAuthConfigured: boolean;
  children: ReactNode;
}

export function AppShell({ userEmail, isAuthConfigured, children }: AppShellProps) {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-surface text-text-primary">
      <SidebarNav />

      <div className="flex min-w-0 flex-1 flex-col">
        <SiteHeader
          userEmail={userEmail}
          isConfigured={isAuthConfigured}
          isMobileNavOpen={isMobileNavOpen}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
        />

        <main className="flex-1">{children}</main>

        <footer className="border-t border-border-subtle bg-surface-elevated">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>Traveler Helper Platform · Phase 0 Foundation</span>
            <span className="font-mono">Next.js · TypeScript · Tailwind CSS · Supabase Auth</span>
          </div>
        </footer>
      </div>

      <MobileNav
        isOpen={isMobileNavOpen}
        onClose={() => setIsMobileNavOpen(false)}
        userEmail={userEmail}
        isConfigured={isAuthConfigured}
      />
    </div>
  );
}
