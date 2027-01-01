"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { PAYMENTS_OFFICIAL } from "@/features/currency-helper/data/payments-official-data";
import { INSURANCE_OFFICIAL } from "@/features/travel-insurance/data/insurance-official-data";
import type { VisaChecklistResult } from "@/features/visa-checker/types";
import { SAFETY_OFFICIAL } from "@/features/women-safety/data/safety-official-data";
import type { TrustedContact } from "@/features/women-safety/types";
import {
  clearOfflineSnapshots,
  formatSnapshotDate,
  OFFLINE_CACHE_KEYS,
  type OfflineSnapshot,
  readOfflineSnapshot,
} from "../offline-cache";
import { OfflineSwRegister } from "./OfflineSwRegister";

interface CachedFxPayload {
  date: string;
  attribution: string;
  rates_inr_per_unit: Record<string, number>;
}

const TRUSTED_STORAGE_KEY = "safargo_trusted_contacts";

export function TravelKitClient() {
  const [fxSnap, setFxSnap] = useState<OfflineSnapshot<CachedFxPayload> | null>(null);
  const [visaSnap, setVisaSnap] = useState<OfflineSnapshot<VisaChecklistResult> | null>(null);
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [pinnedPolicyId, setPinnedPolicyId] = useState(INSURANCE_OFFICIAL.policies[0]?.id ?? "");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    setFxSnap(readOfflineSnapshot<CachedFxPayload>(OFFLINE_CACHE_KEYS.fx));
    setVisaSnap(readOfflineSnapshot<VisaChecklistResult>(OFFLINE_CACHE_KEYS.visa));
    try {
      const rawContacts = localStorage.getItem(TRUSTED_STORAGE_KEY);
      if (rawContacts) {
        const parsed = JSON.parse(rawContacts) as TrustedContact[];
        if (Array.isArray(parsed)) setContacts(parsed);
      }
      const savedPolicy = readOfflineSnapshot<string>(OFFLINE_CACHE_KEYS.insurance);
      if (savedPolicy?.data) setPinnedPolicyId(savedPolicy.data);
    } catch {
      // Ignore restricted storage
    }
  }, []);

  const pinnedPolicy =
    INSURANCE_OFFICIAL.policies.find((p) => p.id === pinnedPolicyId) ??
    INSURANCE_OFFICIAL.policies[0];

  const upiEntry = PAYMENTS_OFFICIAL.upi_global;

  function handleClearCache() {
    clearOfflineSnapshots();
    setFxSnap(null);
    setVisaSnap(null);
    setStatusMsg("Cleared cached reference snapshots from this device.");
  }

  return (
    <div className="space-y-6">
      <div className="dhruv-no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-4">
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold text-navy-brand">
            Offline-ready Pocket Travel Kit (device only)
          </p>
          <p className="text-xs text-text-muted">
            Combines your emergency numbers, last cached FX &amp; visa records, DGCA rights, and
            policy grievance line into one printable A4 / PDF sheet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OfflineSwRegister />
          <Button type="button" variant="primary" size="sm" onClick={() => window.print()}>
            Print / Save PDF
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleClearCache}>
            Clear cache
          </Button>
        </div>
      </div>

      {statusMsg ? (
        <p role="status" className="text-xs font-medium text-text-primary">
          {statusMsg}
        </p>
      ) : null}

      {/* 1. #2 Emergency & Trusted Contacts */}
      <Card className="dhruv-print-card">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>1. Emergency Numbers &amp; Trusted Contacts</CardTitle>
            <Badge variant="success">Always available</Badge>
          </div>
          <CardDescription>
            Source: Government of India ERSS (112.gov.in) &amp; district police portals.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {SAFETY_OFFICIAL.national_helplines.slice(0, 8).map((h) => (
              <a
                key={h.id}
                href={`tel:${h.number}`}
                className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs hover:border-accent"
              >
                <span className="truncate font-medium text-text-primary">
                  {h.label.split("(")[0]?.trim()}
                </span>
                <span className="shrink-0 font-mono font-bold text-accent tabular-nums">
                  {h.number}
                </span>
              </a>
            ))}
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface p-3 text-xs">
            <p className="font-semibold text-navy-brand">Your saved trusted contacts (device only)</p>
            {contacts.length === 0 ? (
              <p className="mt-1 text-text-muted">
                None saved yet.{" "}
                <Link href="/features/women-safety" className="text-accent underline">
                  Add contacts in Women-First Safety
                </Link>
                .
              </p>
            ) : (
              <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {contacts.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2">
                    <span className="font-medium text-text-primary">{c.name}</span>
                    <a href={`tel:${c.phone}`} className="font-mono text-accent tabular-nums">
                      {c.phone}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2. #12 Currency, DCC & UPI */}
      <Card className="dhruv-print-card">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>2. FX Snapshot, Card DCC Warning &amp; UPI Countries</CardTitle>
            <Badge variant={fxSnap ? "success" : "amber"}>
              {fxSnap ? `Cached · ${formatSnapshotDate(fxSnap.cachedAt)}` : "Visit Currency Helper"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {fxSnap ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {(["USD", "EUR", "GBP", "AED", "SGD"] as const).map((code) => (
                <div
                  key={code}
                  className="rounded-xl border border-border-subtle bg-surface p-2.5 text-center"
                >
                  <div className="text-text-muted">1 {code}</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-text-primary tabular-nums">
                    ₹{fxSnap.data.rates_inr_per_unit[code]?.toFixed(2) ?? "—"}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-text-muted">
              No cached FX rate yet. Open{" "}
              <Link href="/features/currency-helper" className="text-accent underline">
                Currency &amp; Payment Helper
              </Link>{" "}
              once online to save the latest ECB rates.
            </p>
          )}
          <p className="text-text-muted">
            <strong className="text-text-primary">Always pay in local currency:</strong> HDFC DCC{" "}
            <strong>1% + taxes</strong> · ICICI DCC <strong>3.50% + GST</strong> (on top of
            merchant spread). Live UPI International ({upiEntry.countries.length} countries):{" "}
            {upiEntry.countries.join(", ")}.
          </p>
        </CardContent>
      </Card>

      {/* 3. #14 Visa Snapshot */}
      <Card className="dhruv-print-card">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>3. Last Checked Visa / Permit Checklist</CardTitle>
            <Badge variant={visaSnap ? "success" : "amber"}>
              {visaSnap
                ? `Cached · ${formatSnapshotDate(visaSnap.cachedAt)}`
                : "Visit Visa Checker"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="text-xs">
          {visaSnap ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-navy-brand">
                {visaSnap.data.passport} → {visaSnap.data.destination} ({visaSnap.data.purpose})
              </p>
              <p className="text-text-muted">
                <strong className="text-text-primary">Entry:</strong>{" "}
                {visaSnap.data.entryTypeDisplay} · <strong className="text-text-primary">Fee:</strong>{" "}
                {visaSnap.data.feeDisplay}
              </p>
              <ul className="list-disc space-y-1 pl-5 text-text-primary">
                {visaSnap.data.documents.map((doc) => (
                  <li key={doc}>{doc}</li>
                ))}
              </ul>
              <p className="text-text-muted">Official source: {visaSnap.data.sourceUrl}</p>
            </div>
          ) : (
            <p className="text-text-muted">
              No visa checklist cached yet. Open{" "}
              <Link href="/features/visa-checker" className="text-accent underline">
                Visa, Entry &amp; Permits
              </Link>{" "}
              once to pin your destination checklist here.
            </p>
          )}
        </CardContent>
      </Card>

      {/* 4. #15 DGCA Quick Rights */}
      <Card className="dhruv-print-card">
        <CardHeader>
          <CardTitle>4. Flight &amp; Baggage Rights Cheat-Sheet</CardTitle>
          <CardDescription>
            Sources: DGCA CAR Sec. 3 Series M (Part II &amp; IV), Lok Sabha Q. 3446 (12 Mar 2026),
            Montreal Convention Art. 22(2).
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-surface p-3">
            <strong className="text-navy-brand">Domestic baggage cap:</strong> Rs. 20,000 / passenger
            (cargo Rs. 350/kg). Get PIR before exiting arrivals.
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface p-3">
            <strong className="text-navy-brand">International baggage cap:</strong> 1,519 SDR
            (Montreal Convention, eff. 28 Dec 2024; Mar 2026 reply still cites 1,131 SDR).
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface p-3">
            <strong className="text-navy-brand">Denied boarding:</strong> 200% up to ₹10,000 (1–24h)
            or 400% up to ₹20,000 (&gt;24h / declined).
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface p-3">
            <strong className="text-navy-brand">Refunds &amp; escalation:</strong> 7d card · 21
            working days agent · Immediate cash · AirSewa: https://airsewa.gov.in/
          </div>
        </CardContent>
      </Card>

      {/* 5. #17 Insurance Quick Reference */}
      {pinnedPolicy ? (
        <Card className="dhruv-print-card">
          <CardHeader>
            <CardTitle>5. Travel Insurance Grievance Card</CardTitle>
            <CardDescription>
              Select your insurer wording below (stored only in this browser view).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs [overflow-wrap:anywhere]">
            <select
              aria-label="Choose your travel insurance policy"
              value={pinnedPolicyId}
              onChange={(e) => setPinnedPolicyId(e.target.value)}
              className="dhruv-no-print min-h-[42px] w-full max-w-md rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {INSURANCE_OFFICIAL.policies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.insurer.split(" ")[0]} — {p.product}
                </option>
              ))}
            </select>
            <div className="rounded-xl border border-border-subtle bg-surface p-3 space-y-1">
              <p className="font-semibold text-navy-brand">
                {pinnedPolicy.insurer} — {pinnedPolicy.product}
              </p>
              <p className="font-mono text-text-muted">UIN: {pinnedPolicy.uin}</p>
              <p>
                <strong className="text-text-primary">PED lookback:</strong>{" "}
                {pinnedPolicy.pre_existing_lookback}
              </p>
              <p>
                <strong className="text-text-primary">Claims &amp; grievance:</strong>{" "}
                {pinnedPolicy.grievance_and_claims}
              </p>
              <p className="text-text-muted">
                IRDAI Bima Bharosa escalation: {INSURANCE_OFFICIAL.regulator.bima_bharosa_url}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
