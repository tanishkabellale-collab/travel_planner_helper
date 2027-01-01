"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ExternalLinkIcon, ShieldIcon } from "@/components/ui/Icons";
import { OfflineSwRegister } from "@/features/shared-dhruv/components/OfflineSwRegister";
import {
  CRIME_STATS_STALE_DAYS,
  SAFETY_OFFICIAL,
  SAFETY_RULES_STALE_DAYS,
} from "../data/safety-official-data";
import {
  parseTrustedContactsJson,
  serializeTrustedContacts,
} from "../lib/safety-contacts";
import type { TrustedContact } from "../types";
import { SAFETY_STATUS_META, SafetySourceBanner } from "./SafetySourceBanner";

interface WomenSafetyExplorerProps {
  evaluatedAtIso: string;
}

const STORAGE_KEY = "safargo_trusted_contacts";

export function WomenSafetyExplorer({ evaluatedAtIso }: WomenSafetyExplorerProps) {
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [shareText, setShareText] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState("all");

  const filteredLocalHelplines = useMemo(() => {
    if (regionFilter === "all") return SAFETY_OFFICIAL.helplines;
    return SAFETY_OFFICIAL.helplines.filter((h) =>
      h.scope.toLowerCase().includes(regionFilter.toLowerCase()),
    );
  }, [regionFilter]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TrustedContact[];
        if (Array.isArray(parsed)) {
          setContacts(parsed);
        }
      }
    } catch {
      // Ignore restricted storage environments
    }
  }, []);

  const nowMs = useMemo(() => {
    const parsed = new Date(evaluatedAtIso).getTime();
    return Number.isNaN(parsed) ? undefined : parsed;
  }, [evaluatedAtIso]);

  function saveContacts(next: TrustedContact[]) {
    setContacts(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore restricted storage
    }
  }

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    saveContacts([
      ...contacts,
      { id: crypto.randomUUID(), name: name.trim(), phone: phone.trim() },
    ]);
    setName("");
    setPhone("");
  }

  function handleRemove(id: string) {
    saveContacts(contacts.filter((contact) => contact.id !== id));
  }

  function handleClearAll() {
    setContacts([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore restricted storage
    }
    setStatusMsg("All trusted contacts deleted from this device.");
  }

  function handleExportContacts() {
    const blob = new Blob([serializeTrustedContacts(contacts.map((c) => ({ ...c, relation: "" })))], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "safargo-trusted-contacts.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Exported trusted contacts JSON backup.");
  }

  async function handleImportContacts(file: File | null) {
    if (!file) return;
    const text = await file.text();
    const res = parseTrustedContactsJson(text);
    if (!res.ok) {
      setStatusMsg(res.error);
      return;
    }
    saveContacts(res.contacts.map(({ id, name: n, phone: p }) => ({ id, name: n, phone: p })));
    setStatusMsg(`Imported ${res.contacts.length} trusted contact${res.contacts.length === 1 ? "" : "s"}.`);
  }

  // Location NEVER leaves the device unless the user explicitly clicks this button.
  function handleShareOnce() {
    setStatusMsg("Requesting your current location once…");
    setShareText(null);
    if (!navigator.geolocation) {
      setStatusMsg("Geolocation is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const message = `I am sharing my current location via Safar Go: https://maps.google.com/?q=${latitude.toFixed(
          5,
        )},${longitude.toFixed(5)}`;
        setShareText(message);
        setStatusMsg("Ready to copy or share. Nothing has been sent automatically.");
      },
      () => {
        setStatusMsg("Location permission was denied. No location was shared.");
      },
      { timeout: 10_000 },
    );
  }

  async function handleCopy() {
    if (!shareText) return;
    try {
      await navigator.clipboard.writeText(shareText);
      setStatusMsg("Location message copied. Paste it into your chosen app.");
    } catch {
      setStatusMsg("Select and copy the message box manually.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Important transparency boundary */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-amber-brand/40 bg-amber-soft p-4 text-sm text-text-primary"
      >
        <Badge variant="amber" className="mt-0.5 shrink-0">
          Important limit
        </Badge>
        <p className="leading-relaxed">
          A website <strong>cannot</strong> track your location in the background. Safar Go never
          computes a safety score or colours areas as &ldquo;safe&rdquo; or &ldquo;unsafe&rdquo;.
        </p>
      </div>

      {/* Emergency quick dial */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <a
          href="tel:112"
          className="flex min-h-[76px] items-center justify-between gap-4 rounded-2xl border border-[var(--danger)]/45 bg-[var(--danger-soft)] px-5 py-4 transition-colors hover:border-[var(--danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <div className="min-w-0">
            <p className="font-mono text-xl font-bold tabular-nums text-[var(--danger)]">
              Call 112
            </p>
            <p className="mt-0.5 text-sm text-text-primary">
              ERSS — Police, ambulance, fire (24×7 India)
            </p>
          </div>
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--danger)] font-mono text-xs font-bold text-white">
            SOS
          </span>
        </a>

        <a
          href="tel:181"
          className="flex min-h-[76px] items-center justify-between gap-4 rounded-2xl border border-success/45 bg-success-soft px-5 py-4 transition-colors hover:border-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <div className="min-w-0">
            <p className="font-mono text-xl font-bold tabular-nums text-success">Call 181</p>
            <p className="mt-0.5 text-sm text-text-primary">24×7 Women Helpline (WHL · India)</p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success text-white">
            <ShieldIcon className="h-5 w-5" />
          </span>
        </a>
      </div>

      {/* All-India emergency & safety helplines (deduplicated) */}
      <Card>
        <CardHeader>
          <CardTitle>All-India emergency &amp; safety helplines</CardTitle>
          <CardDescription>
            Tap any number to place a direct call, or check its linked government source.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {SAFETY_OFFICIAL.national_helplines.map((helpline) => {
              const statusMeta = SAFETY_STATUS_META[helpline.status];
              return (
                <li
                  key={helpline.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy-brand">{helpline.label}</p>
                      <p className="mt-0.5 text-xs text-text-muted">{helpline.scope}</p>
                    </div>
                    <a
                      href={`tel:${helpline.number}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl border border-border-subtle bg-surface-elevated px-3 font-mono text-sm font-semibold tabular-nums text-accent transition-colors hover:border-[var(--card-hover-border)] hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {helpline.number}
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    <a
                      href={helpline.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <span>Source</span>
                      <ExternalLinkIcon className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {/* District-specific extras (Pune, Kerala, UP — zero duplicates of national numbers) */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <CardTitle>State &amp; district helplines</CardTitle>
              <CardDescription>
                Verified regional numbers not listed above. More states will be added as official
                directories are verified.
              </CardDescription>
            </div>
            <Link
              href="/features/my-travel-kit"
              className="dhruv-no-print inline-flex min-h-[34px] items-center rounded-lg border border-border-subtle bg-surface px-3 text-xs font-medium text-navy-brand hover:bg-surface-elevated"
            >
              Open Pocket Kit
            </Link>
            <OfflineSwRegister />
          </div>
          <fieldset className="mt-2 flex flex-wrap gap-2">
            <legend className="sr-only">Filter regional helplines by state</legend>
            {[
              { id: "all", label: "All regions" },
              { id: "pune", label: "Pune / MH" },
              { id: "kerala", label: "Kerala" },
              { id: "uttar pradesh", label: "Uttar Pradesh" },
            ].map((chip) => {
              const active = regionFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRegionFilter(chip.id)}
                  className={[
                    "min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    active
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border-subtle bg-surface text-text-primary hover:border-[var(--card-hover-border)]",
                  ].join(" ")}
                >
                  {chip.label}
                </button>
              );
            })}
          </fieldset>
        </CardHeader>

        <CardContent>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredLocalHelplines.map((helpline) => {
              const statusMeta = SAFETY_STATUS_META[helpline.status];
              return (
                <li
                  key={helpline.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy-brand">{helpline.label}</p>
                      <p className="mt-0.5 text-xs text-text-muted">{helpline.scope}</p>
                    </div>
                    <a
                      href={`tel:${helpline.number}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl border border-border-subtle bg-surface-elevated px-3 font-mono text-sm font-semibold tabular-nums text-accent transition-colors hover:border-[var(--card-hover-border)] hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {helpline.number}
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    <a
                      href={helpline.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <span>Source</span>
                      <ExternalLinkIcon className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {/* One Stop Centre & NCRB honest disclosures */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {SAFETY_OFFICIAL.one_stop_centres.map((osc) => (
          <Card key={osc.id}>
            <CardHeader>
              <CardTitle>{osc.name}</CardTitle>
              <CardDescription>{osc.address}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-text-muted">
                <strong className="text-text-primary">Phone:</strong> {osc.phone}
              </p>
              <SafetySourceBanner
                status={osc.status}
                sourceUrl={osc.source_url}
                sourceLabel={osc.publisher}
                checkedAt={osc.fetched_at}
                staleAfterDays={SAFETY_RULES_STALE_DAYS}
                note={osc.note}
                nowMs={nowMs}
              />
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardHeader>
            <CardTitle>NCRB Crime Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-text-muted">
              {SAFETY_OFFICIAL.crime_statistics.note}
            </p>
            <SafetySourceBanner
              status={SAFETY_OFFICIAL.crime_statistics.status}
              sourceUrl={SAFETY_OFFICIAL.crime_statistics.dataset_url}
              sourceLabel={SAFETY_OFFICIAL.crime_statistics.publisher}
              checkedAt={SAFETY_OFFICIAL.crime_statistics.fetched_at}
              staleAfterDays={CRIME_STATS_STALE_DAYS}
              nowMs={nowMs}
            />
          </CardContent>
        </Card>
      </div>

      {/* Explicit one-time location share */}
      <Card>
        <CardHeader>
          <CardTitle>Share location once (only when you press)</CardTitle>
          <CardDescription>
            Location stays on your device until you press the button below and paste the link
            yourself. Nothing is logged on our server.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Button type="button" variant="primary" size="md" onClick={handleShareOnce}>
            Share current location once
          </Button>

          {statusMsg ? (
            <p role="status" className="text-sm font-medium text-text-primary">
              {statusMsg}
            </p>
          ) : null}

          {shareText ? (
            <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4">
              <p className="break-all font-mono text-xs text-text-primary">{shareText}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
                  Copy message
                </Button>
                <a
                  href={`sms:${contacts[0]?.phone ?? ""}?body=${encodeURIComponent(shareText)}`}
                  className="inline-flex min-h-[34px] items-center rounded-lg border border-border-subtle bg-surface-elevated px-3 text-xs font-semibold text-navy-brand transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Open SMS draft{contacts[0] ? ` (${contacts[0].name})` : ""}
                </a>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] items-center rounded-lg border border-border-subtle bg-surface-elevated px-3 text-xs font-semibold text-accent transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Share on WhatsApp
                </a>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              Print pocket safety card
            </Button>
            <span className="text-xs text-text-muted">
              A browser cannot track your location in the background — only you send each message.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Device-only trusted contacts */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <CardTitle>Trusted contacts (stored only on this device)</CardTitle>
              <CardDescription>
                Stored locally in your browser only — never sent to Safar Go servers. Remove
                individual entries or delete all at any time.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {contacts.length > 0 ? (
                <Button type="button" variant="outline" size="sm" onClick={handleExportContacts}>
                  Export JSON
                </Button>
              ) : null}
              <label className="inline-flex min-h-[34px] cursor-pointer items-center rounded-lg border border-border-subtle bg-surface px-3 text-xs font-medium text-text-primary transition-colors hover:bg-surface-elevated">
                <span>Import JSON</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(e) => {
                    void handleImportContacts(e.target.files?.[0] ?? null);
                    e.target.value = "";
                  }}
                />
              </label>
              {contacts.length > 0 ? (
                <Button type="button" variant="outline" size="sm" onClick={handleClearAll}>
                  Delete all
                </Button>
              ) : null}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contact name"
              aria-label="Contact name"
              required
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Phone number"
              aria-label="Contact phone number"
              required
              className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
            <Button type="submit" variant="primary" size="md">
              Add contact
            </Button>
          </form>

          {contacts.length === 0 ? (
            <p className="text-sm text-text-muted">
              No contacts saved yet. Add someone you trust to dial them quickly.
            </p>
          ) : (
            <ul className="space-y-2">
              {contacts.map((contact) => (
                <li
                  key={contact.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-brand">{contact.name}</p>
                    <p className="font-mono text-xs tabular-nums text-text-muted">
                      {contact.phone}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`tel:${contact.phone}`}
                      className="inline-flex min-h-[38px] items-center rounded-lg border border-border-subtle bg-surface-elevated px-3 text-xs font-semibold text-navy-brand transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      Call
                    </a>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${contact.name}`}
                      onClick={() => handleRemove(contact.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <p
        role="note"
        className="rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 pb-6 text-xs leading-relaxed text-text-muted md:pb-3"
      >
        <strong className="text-text-primary">Note:</strong> Helplines and official centre details
        can change without notice. Confirm with the linked official source whenever possible, and in
        an active emergency call <strong className="text-text-primary">112</strong> or{" "}
        <strong className="text-text-primary">181</strong> directly. Safar Go provides sourced
        reference information — not legal or safety advice.
      </p>

      {/* Mobile thumb-zone quick-dial bar (Design 3 pattern) */}
      <section
        aria-label="Quick emergency dial"
        className="dhruv-no-print sticky bottom-16 z-20 flex items-center gap-2 rounded-2xl border border-danger/30 bg-surface-elevated/95 p-2 shadow-sm backdrop-blur md:hidden"
      >
        <a
          href="tel:112"
          className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-danger px-3 text-sm font-bold text-white"
        >
          Call 112
        </a>
        <a
          href="tel:181"
          className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-danger/40 bg-danger-soft px-3 text-sm font-bold text-danger"
        >
          Call 181
        </a>
        <Link
          href="/features/my-travel-kit"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-subtle bg-surface px-3 text-xs font-semibold text-navy-brand"
        >
          Kit
        </Link>
      </section>
    </div>
  );
}
