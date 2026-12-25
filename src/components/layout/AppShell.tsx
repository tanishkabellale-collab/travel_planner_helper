"use client";

import { type ReactNode, useState } from "react";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { MobileNav } from "@/components/layout/MobileNav";
import { SiteHeader } from "@/components/layout/SiteHeader";

interface AppShellProps {
  userEmail: string | null;
  isAuthConfigured: boolean;
  children: ReactNode;
}

export function AppShell({ userEmail, isAuthConfigured, children }: AppShellProps) {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-surface pb-16 text-text-primary md:pb-0">
      <SiteHeader
        userEmail={userEmail}
        isConfigured={isAuthConfigured}
        isMobileNavOpen={isMobileNavOpen}
        onOpenMobileNav={() => setIsMobileNavOpen(true)}
      />

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border-subtle bg-surface-elevated">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>Safar Go — Your trusted local guide, exactly when you need it.</span>
          <span className="font-mono">
            Safar Go · Connectivity, PowerMap, VerifiedCare &amp; MenuLens (Demo Data)
          </span>
        </div>
      </footer>

      <MobileNav
        isOpen={isMobileNavOpen}
        onClose={() => setIsMobileNavOpen(false)}
        userEmail={userEmail}
        isConfigured={isAuthConfigured}
      />

      <MobileBottomNav userEmail={userEmail} isConfigured={isAuthConfigured} />
    </div>
  );
}
