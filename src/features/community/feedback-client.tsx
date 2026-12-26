"use client";

import { useState } from "react";
import { Heart, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FeedbackClient() {
  const [category, setCategory] = useState("other");
  const [description, setDescription] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not send feedback.");
        return;
      }
      setSent(true);
      setDescription("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[720px] px-4 py-6 lg:px-8">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Heart className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Feedback &amp; Support Case
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Report abuse, a data mistake, or share an idea with the Travelerly
              team.
            </p>
          </div>
        </div>

        {sent ? (
          <div className="flex items-center gap-2 rounded-[12px] border border-[#B8D7C7] bg-[var(--success-bg)] p-4 text-[var(--green)]">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Case submitted with status <strong>open</strong>. Thank you!</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Category"
              className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px]"
            >
              <option value="other">General feedback</option>
              <option value="data_error">Data mistake</option>
              <option value="safety">Safety / abuse report</option>
              <option value="scam">Scam report</option>
              <option value="account">Account help</option>
            </select>
            <textarea
              required
              minLength={5}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue clearly (avoid personal health details)."
              className="w-full rounded-[8px] border border-[var(--border)] bg-white p-3 text-[16px]"
            />
            {error ? <p role="alert" className="text-[14px] text-[var(--danger)]">{error}</p> : null}
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "Sending…" : "Submit case"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
