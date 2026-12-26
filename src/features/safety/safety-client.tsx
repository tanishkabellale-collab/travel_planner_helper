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
        setStatusMsg(
          "Ready to copy or share. Nothing has been sent automatically."
        );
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
    <div className="mx-auto max-w-[920px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold leading-tight text-[var(--maroon)]">
              Women & Solo Safety
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Trusted contacts, one-tap 112/181 dialing, and explicit one-time
              location sharing.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-[12px] border border-[#D8A84E] bg-[var(--amber)]/40 p-4 text-[15px] text-[var(--ink)]">
          <p className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--maroon)]" aria-hidden="true" />
            <span>
              <strong>Important limit:</strong> A website{" "}
              <strong>cannot</strong> track your location in the background. We
              also never label an area &ldquo;safe&rdquo; or &ldquo;unsafe&rdquo;
              without dated, sourced data.
            </span>
          </p>
        </div>
      </div>

      {/* Emergency quick call */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <a
          href="tel:112"
          className="flex min-h-[76px] items-center justify-between rounded-[16px] border-2 border-[var(--maroon)] bg-[var(--card)] px-5 py-4 hover:bg-[#FFF0D4]"
        >
          <div>
            <p className="font-bold text-[20px] text-[var(--maroon)]">Call 112</p>
            <p className="text-[14px] text-[var(--ink-muted)]">Police, ambulance, fire</p>
          </div>
          <PhoneCall className="h-6 w-6 text-[var(--maroon)]" aria-hidden="true" />
        </a>
        <a
          href="tel:181"
          className="flex min-h-[76px] items-center justify-between rounded-[16px] border-2 border-[var(--green)] bg-[var(--card)] px-5 py-4 hover:bg-[#E7F2EC]"
        >
          <div>
            <p className="font-bold text-[20px] text-[var(--green)]">Call 181</p>
            <p className="text-[14px] text-[var(--ink-muted)]">24×7 Women Helpline</p>
          </div>
          <PhoneCall className="h-6 w-6 text-[var(--green)]" aria-hidden="true" />
        </a>
      </div>

      {/* Explicit user-action location share */}
      <section className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-4">
        <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
          Share location once (only when you press)
        </h2>
        <p className="text-[15px] text-[var(--ink-muted)]">
          Location stays on your device until you press the button below and
          paste the link yourself. Nothing is logged on our server.
        </p>
        <Button type="button" variant="maroon" onClick={handleShareOnce}>
          <MapPin className="h-4 w-4" aria-hidden="true" />
          Share current location once
        </Button>

        {statusMsg ? (
          <p role="status" className="text-[14px] font-medium text-[var(--ink)]">
            {statusMsg}
          </p>
        ) : null}

        {shareText ? (
          <div className="space-y-2 rounded-[12px] border border-[var(--border)] bg-[var(--cream)] p-4">
            <p className="break-all text-[14px] text-[var(--ink)]">{shareText}</p>
            <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy message
            </Button>
          </div>
        ) : null}
      </section>

      {/* Trusted contacts stored locally in Demo mode */}
      <section className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-4">
        <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
          Trusted contacts (stored on this device)
        </h2>
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contact name"
            aria-label="Contact name"
            required
            className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px]"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number"
            aria-label="Contact phone number"
            required
            className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px]"
          />
          <Button type="submit" variant="primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </Button>
        </form>

        {contacts.length === 0 ? (
          <p className="text-[15px] text-[var(--ink-muted)]">
            No contacts saved yet. Add someone you trust to dial them quickly.
          </p>
        ) : (
          <ul className="space-y-2">
            {contacts.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] px-4 py-3"
              >
                <div>
                  <p className="font-semibold text-[var(--ink)]">{c.name}</p>
                  <p className="text-[14px] text-[var(--ink-muted)] tabular-nums">{c.phone}</p>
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
                    <Trash2 className="h-4 w-4 text-[var(--danger)]" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
