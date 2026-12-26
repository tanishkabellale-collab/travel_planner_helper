"use client";

import { useState } from "react";
import { AlertTriangle, Camera, Utensils } from "lucide-react";
import type { MenuTranslationResponse } from "@/lib/providers/translation";
import { Button } from "@/components/ui/button";

export function MenuLensClient() {
  const [text, setText] = useState("Misal Pav\nPoha\nDal Khichdi");
  const [result, setResult] = useState<MenuTranslationResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);

  async function handleTranslate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not explain menu items.");
        return;
      }
      setResult(data as MenuTranslationResponse);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Utensils className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold leading-tight text-[var(--maroon)]">
              Menu Guide & Lens
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Type dish names from any Indian menu to see plain-English notes,
              dietary flags, spice level, and allergen warnings.
            </p>
          </div>
        </div>

        <form onSubmit={handleTranslate} className="space-y-4">
          <div>
            <label
              htmlFor="menu-text"
              className="mb-1.5 block text-[15px] font-semibold"
            >
              Dish names (one per line or comma-separated)
            </label>
            <textarea
              id="menu-text"
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--border)] bg-white p-3 text-[16px]"
              placeholder="Misal Pav, Puran Poli, Masala Dosa…"
            />
          </div>

          <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] p-3 text-[14px] text-[var(--ink-muted)]">
            <label className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-[var(--ink)] cursor-pointer">
              <Camera className="h-4 w-4 text-[var(--maroon)]" aria-hidden="true" />
              <span>Attach menu photo (optional — never stored)</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? null)}
              />
            </label>
            <p className="mt-1 text-[13px]">
              Uploaded menu photos stay strictly in your browser and are{" "}
              <strong>not uploaded or saved</strong> by default. Live OCR requires
              Bhashini/AI approval in a later release.
            </p>
            {photoName ? (
              <p className="mt-1 text-[13px] font-semibold text-[var(--green)]">
                Selected locally (not stored): {photoName}
              </p>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="text-[14px] font-semibold text-[var(--danger)]">
              {error}
            </p>
          ) : null}

          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? "Checking menu…" : "Explain dishes"}
          </Button>
        </form>
      </div>

      {result ? (
        <div className="space-y-4">
          <div className="rounded-[12px] border border-[#D8A84E] bg-[var(--amber)]/45 p-4 text-[14px] text-[var(--ink)]">
            <p className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--maroon)]" aria-hidden="true" />
              <span>{result.disclaimer}</span>
            </p>
          </div>

          {result.items.map((item) => (
            <article
              key={item.dish}
              className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 space-y-2"
            >
              <h2 className="font-heading text-[26px] font-bold text-[var(--maroon)]">
                {item.dish}
              </h2>
              <p className="text-[16px] font-semibold text-[var(--ink)]">
                {item.translation}
              </p>
              <p className="text-[15px] text-[var(--ink-muted)]">
                {item.explanation}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-[14px] sm:grid-cols-4">
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Veg</dt>
                  <dd className="font-bold">{item.veg}</dd>
                </div>
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Jain option</dt>
                  <dd className="font-bold">{item.jainOption}</dd>
                </div>
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Halal</dt>
                  <dd className="font-bold">{item.halal}</dd>
                </div>
                <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">Spice</dt>
                  <dd className="font-bold">{item.spice}</dd>
                </div>
              </dl>
              <p className="pt-1 text-[14px] text-[var(--ink)]">
                <strong>Allergens:</strong> {item.allergens}
              </p>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
