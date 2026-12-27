"use client";

import { type ReactNode, useState } from "react";
import { HelpNowModal } from "@/components/help/HelpNowModal";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { MobileNav } from "@/components/layout/MobileNav";
import { SiteHeader } from "@/components/layout/SiteHeader";
import type { SupportedStateId } from "@/lib/state-theme";

interface AppShellProps {
  userEmail: string | null;
  isAuthConfigured: boolean;
  stateTheme?: SupportedStateId;
  children: ReactNode;
}

export function AppShell({
  userEmail,
  isAuthConfigured,
  stateTheme = "maharashtra",
  children,
}: AppShellProps) {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isHelpNowOpen, setIsHelpNowOpen] = useState(false);

  return (
    <div
      data-state={stateTheme}
      className="flex min-h-screen flex-col bg-surface pb-16 text-text-primary lg:pb-0"
    >
      <SiteHeader
        userEmail={userEmail}
        isConfigured={isAuthConfigured}
        isMobileNavOpen={isMobileNavOpen}
        onOpenMobileNav={() => setIsMobileNavOpen(true)}
        onOpenHelpNow={() => setIsHelpNowOpen(true)}
      />

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border-subtle bg-surface-elevated">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-[#625D55] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            SAFAR GO — Your verified local travel companion · Plan smarter. Travel safer. Explore
            locally.
          </span>
          <span className="font-mono text-[#756F66]">
            Active Modules: Connectivity, Safety, PowerMap, VerifiedCare, MenuLens, LocalPicks,
            Phrasebook, Currency &amp; Fees, Visa &amp; Entry, Flight Assist &amp; Insurance
          </span>
        </div>
      </footer>

      <MobileNav
        isOpen={isMobileNavOpen}
        onClose={() => setIsMobileNavOpen(false)}
        userEmail={userEmail}
        isConfigured={isAuthConfigured}
        onOpenHelpNow={() => setIsHelpNowOpen(true)}
      />

      <MobileBottomNav
        userEmail={userEmail}
        isConfigured={isAuthConfigured}
        onOpenCategories={() => setIsMobileNavOpen(true)}
        onOpenHelpNow={() => setIsHelpNowOpen(true)}
      />

      <HelpNowModal isOpen={isHelpNowOpen} onClose={() => setIsHelpNowOpen(false)} />
    </div>
  );
}
