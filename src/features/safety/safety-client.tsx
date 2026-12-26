"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Copy,
  MapPin,
  PhoneCall,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SAFETY_OFFICIAL } from "@/lib/official-data/loader";
import {
  AdviceDisclaimer,
  OfficialSourceBar,
  OfficialStatusPill,
  type OfficialStatus,
} from "@/components/ui/official-source-bar";

interface TrustedContact {
  id: string;
  name: string;
  phone: string;
}

const STORAGE_KEY = "travelerly_trusted_contacts";

function loadContacts(): TrustedContact[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TrustedContact[]) : [];
  } catch {
    return [];
  }
}

const ALL_INDIA_HELPLINES: Array<{
  number: string;
  label: string;
  scope: string;
  sourceUrl: string;
  status: OfficialStatus;
}> = [
  { number: "112", label: "ERSS — Police, Fire, Ambulance (24×7)", scope: "All India", sourceUrl: "https://112.gov.in/", status: "verified_official" },
  { number: "181", label: "Women Helpline (WHL, 24×7)", scope: "All India", sourceUrl: "https://www.myscheme.gov.in/schemes/whl", status: "verified_official" },
  { number: "1091", label: "Women in Distress (Police desk)", scope: "All India", sourceUrl: "https://pune.gov.in/en/helpline/", status: "verified_official" },
  { number: "1098", label: "Childline (Children in distress)", scope: "All India", sourceUrl: "https://pune.gov.in/en/helpline/", status: "verified_official" },
  { number: "1930", label: "Cyber Crime / UPI & Card Fraud (I4C/MHA)", scope: "All India", sourceUrl: "https://cybercrime.gov.in/", status: "needs_verification" },
  { number: "1363", label: "Tourist Helpline (Ministry of Tourism)", scope: "All India", sourceUrl: "https://tourism.gov.in/", status: "needs_verification" },
  { number: "139", label: "Indian Railways Helpline (RailMadad)", scope: "All India", sourceUrl: "https://railmadad.indianrailways.gov.in/", status: "needs_verification" },
  { number: "108", label: "Emergency Ambulance", scope: "All India (most states)", sourceUrl: "https://pune.gov.in/en/helpline/", status: "verified_official" },
  { number: "102", label: "Pregnancy / Maternal Ambulance", scope: "All India (state networks)", sourceUrl: "https://nhm.gov.in/", status: "needs_verification" },
  { number: "101", label: "Fire Emergency (national)", scope: "All India", sourceUrl: "https://112.gov.in/", status: "needs_verification" },
];

export function SafetyClient() {
  const [contacts, setContacts] = useState<TrustedContact[]>(loadContacts);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [shareText, setShareText] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  function saveContacts(next: TrustedContact[]) {
    setContacts(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore restricted storage
    }
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    saveContacts([
      ...contacts,
      { id: crypto.randomUUID(), name: name.trim(), phone: phone.trim() },
    ]);
    setName("");
    setPhone("");
  }

  function handleRemove(id: string) {
    saveContacts(contacts.filter((c) => c.id !== id));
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

  // Location NEVER leaves the device unless the user explicitly clicks this button.
  function handleShareOnce() {
    setStatusMsg("Requesting your current location once…");
    setShareText(null);
    if (!navigator.geolocation) {
      setStatusMsg("Geolocation is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const msg = `I am sharing my current location via Travelerly: https://maps.google.com/?q=${latitude.toFixed(
          5
        )},${longitude.toFixed(5)}`;
        setShareText(msg);
        setStatusMsg("Ready to copy or share. Nothing has been sent automatically.");
      },
      () => {
        setStatusMsg("Location permission was denied. No location was shared.");
      },
      { timeout: 10_000 }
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
    <div className="mx-auto max-w-[960px] space-y-6 px-4 py-8 lg:px-8">
      <header className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border border-[var(--emergency)]/50 bg-[var(--emergency)]/15 text-[#F28B82]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-heading text-[36px] font-semibold leading-tight text-[var(--text)]">
              All-India Women &amp; Solo Safety
            </h1>
            <p className="mt-1 text-[16px] text-[var(--muted)]">
              Pan-India 24×7 helplines, local district directory example, One Stop Centre guidance,
              explicit one-time location sharing, and device-only trusted contacts.
            </p>
          </div>
        </div>

        <div className="rounded-[12px] border border-[var(--pending)]/40 bg-[var(--pending)]/10 p-4 text-[15px] text-[var(--text)]">
          <p className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--pending)]" aria-hidden="true" />
            <span>
              <strong>Important limit:</strong> A website <strong>cannot</strong> track your
              location in the background. Travelerly never computes a safety score or colours areas
              as &ldquo;safe&rdquo; or &ldquo;unsafe&rdquo;.
            </span>
          </p>
        </div>
      </header>

      {/* Emergency quick call */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <a
          href="tel:112"
          className="flex min-h-[76px] items-center justify-between rounded-[16px] border border-[var(--emergency)]/60 bg-[var(--emergency)]/15 px-5 py-4 transition-colors hover:bg-[var(--emergency)]/25"
        >
          <div>
            <p className="text-[22px] font-semibold tabular-nums text-[var(--text)]">Call 112</p>
            <p className="text-[14px] text-[var(--muted)]">ERSS — Police, ambulance, fire (24×7)</p>
          </div>
          <PhoneCall className="h-6 w-6 text-[#F28B82]" aria-hidden="true" />
        </a>
        <a
          href="tel:181"
          className="flex min-h-[76px] items-center justify-between rounded-[16px] border border-[var(--verified)]/50 bg-[var(--verified)]/12 px-5 py-4 transition-colors hover:bg-[var(--verified)]/20"
        >
          <div>
            <p className="text-[22px] font-semibold tabular-nums text-[var(--text)]">Call 181</p>
            <p className="text-[14px] text-[var(--muted)]">24×7 Women Helpline (WHL)</p>
          </div>
          <PhoneCall className="h-6 w-6 text-[var(--verified)]" aria-hidden="true" />
        </a>
      </div>

      {/* All-India national helplines */}
      <section className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <h2 className="font-heading text-[26px] font-semibold text-[var(--text)]">
          All-India emergency &amp; safety helplines
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ALL_INDIA_HELPLINES.map((h) => (
            <li
              key={h.number}
              className="flex flex-col justify-between gap-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-[var(--text)]">{h.label}</p>
                  <p className="text-[13px] text-[var(--muted)]">{h.scope}</p>
                </div>
                <a
                  href={`tel:${h.number}`}
                  className="inline-flex min-h-[44px] shrink-0 items-center rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--surface-raised)] px-3 text-[16px] font-semibold tabular-nums text-[var(--accent)] hover:bg-[#27303E]"
                >
                  {h.number}
                </a>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <OfficialStatusPill status={h.status} />
                <a
                  href={h.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] text-[var(--accent)] underline"
                >
                  Source
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Local district sample (Pune fetched official directory) */}
      <section className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <h2 className="font-heading text-[24px] font-semibold text-[var(--text)]">
          Example district directory (Pune — more states pending official fetch)
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SAFETY_OFFICIAL.helplines.map((h) => (
            <li
              key={h.id}
              className="flex flex-col justify-between gap-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-[var(--text)]">{h.label}</p>
                  <p className="text-[13px] text-[var(--muted)]">{h.scope}</p>
                </div>
                <a
                  href={`tel:${h.number}`}
                  className="inline-flex min-h-[44px] shrink-0 items-center rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--surface-raised)] px-3 text-[16px] font-semibold tabular-nums text-[var(--accent)] hover:bg-[#27303E]"
                >
                  {h.number}
                </a>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <OfficialStatusPill status={h.status as OfficialStatus} />
                <a
                  href={h.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] text-[var(--accent)] underline"
                >
                  Source
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* One Stop Centre & NCRB honest disclosures */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {SAFETY_OFFICIAL.one_stop_centres.map((osc) => (
          <article
            key={osc.id}
            className="space-y-3 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-5"
          >
            <h2 className="font-heading text-[22px] font-semibold text-[var(--text)]">
              {osc.name}
            </h2>
            <p className="text-[14px] text-[var(--muted)]">{osc.address}</p>
            <p className="text-[14px] text-[var(--muted)]">
              <strong className="text-[var(--text)]">Phone:</strong> {osc.phone}
            </p>
            <OfficialSourceBar
              status={osc.status as OfficialStatus}
              sourceUrl={osc.source_url}
              sourceLabel={osc.publisher}
              checkedAt={osc.fetched_at}
              staleAfterDays={30}
              note={osc.note}
            />
          </article>
        ))}

        <article className="space-y-3 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-5">
          <h2 className="font-heading text-[22px] font-semibold text-[var(--text)]">
            NCRB Crime Statistics
          </h2>
          <p className="text-[14px] leading-relaxed text-[var(--muted)]">
            {SAFETY_OFFICIAL.crime_statistics.note}
          </p>
          <OfficialSourceBar
            status={SAFETY_OFFICIAL.crime_statistics.status as OfficialStatus}
            sourceUrl={SAFETY_OFFICIAL.crime_statistics.dataset_url}
            sourceLabel={SAFETY_OFFICIAL.crime_statistics.publisher}
            checkedAt={SAFETY_OFFICIAL.crime_statistics.fetched_at}
            staleAfterDays={365}
          />
        </article>
      </section>

      {/* Explicit user-action location share */}
      <section className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <h2 className="font-heading text-[26px] font-semibold text-[var(--text)]">
          Share location once (only when you press)
        </h2>
        <p className="text-[15px] text-[var(--muted)]">
          Location stays on your device until you press the button below and paste the link
          yourself. Nothing is logged on our server.
        </p>
        <Button type="button" variant="maroon" onClick={handleShareOnce}>
          <MapPin className="h-4 w-4" aria-hidden="true" />
          Share current location once
        </Button>

        {statusMsg ? (
          <p role="status" className="text-[14px] font-medium text-[var(--text)]">
            {statusMsg}
          </p>
        ) : null}

        {shareText ? (
          <div className="space-y-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)] p-4">
            <p className="break-all text-[14px] text-[var(--text)]">{shareText}</p>
            <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy message
            </Button>
          </div>
        ) : null}
      </section>

      {/* Trusted contacts stored locally with explicit delete */}
      <section className="space-y-4 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-[26px] font-semibold text-[var(--text)]">
            Trusted contacts (stored only on this device)
          </h2>
          {contacts.length > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={handleClearAll}>
              Delete all contacts
            </Button>
          )}
        </div>
        <p className="text-[13px] text-[var(--muted)]">
          Stored locally in your browser&apos;s `localStorage` only — never sent to Travelerly
          servers. You can remove individual entries or delete all at any time.
        </p>

        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contact name"
            aria-label="Contact name"
            required
            className="min-h-[44px] rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)]"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number"
            aria-label="Contact phone number"
            required
            className="min-h-[44px] rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)]"
          />
          <Button type="submit" variant="primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </Button>
        </form>

        {contacts.length === 0 ? (
          <p className="text-[15px] text-[var(--muted)]">
            No contacts saved yet. Add someone you trust to dial them quickly.
          </p>
        ) : (
          <ul className="space-y-2">
            {contacts.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/60 px-4 py-3"
              >
                <div>
                  <p className="font-semibold text-[var(--text)]">{c.name}</p>
                  <p className="text-[14px] tabular-nums text-[var(--muted)]">{c.phone}</p>
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <a href={`tel:${c.phone}`}>
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                      Call
                    </a>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove ${c.name}`}
                    onClick={() => handleRemove(c.id)}
                  >
                    <Trash2 className="h-4 w-4 text-[#F28B82]" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AdviceDisclaimer topic="legal or safety" />
    </div>
  );
}
