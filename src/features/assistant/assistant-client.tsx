"use client";

import { useState } from "react";
import Link from "next/link";
import { Bot, Send, PhoneCall } from "lucide-react";
import type { AssistantReply } from "@/lib/providers/assistant";
import { Button } from "@/components/ui/button";

export function AssistantClient() {
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState<AssistantReply | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not answer right now.");
        return;
      }
      setReply(data as AssistantReply);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[820px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Bot className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Travelerly Assistant
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Answers strictly from verified Travelerly facts — never guesses.
              Rate-limited; no external AI key is required in Demo mode.
            </p>
          </div>
        </div>

        <form onSubmit={handleAsk} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about verified WiFi, doctors, or lifts in Pune…"
            aria-label="Ask Travelerly Assistant"
            className="min-h-[48px] flex-1 rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px]"
          />
          <Button type="submit" variant="maroon" size="lg" disabled={busy}>
            <Send className="h-4 w-4" aria-hidden="true" />
            {busy ? "Checking…" : "Ask"}
          </Button>
        </form>
        {error ? <p role="alert" className="mt-2 text-[14px] text-[var(--danger)]">{error}</p> : null}
      </div>

      {reply ? (
        <article
          className={`gold-ornament-border rounded-[16px] p-6 space-y-3 ${
            reply.mode === "emergency_redirect"
              ? "bg-[var(--danger-bg)] border-[#E5B8B4]"
              : "bg-[var(--card)]"
          }`}
        >
          <p className="whitespace-pre-line text-[16px] text-[var(--ink)]">
            {reply.reply}
          </p>

          {reply.mode === "emergency_redirect" ? (
            <Button asChild variant="danger">
              <a href="tel:112">
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                Call 112 now
              </a>
            </Button>
          ) : null}

          {reply.citations.length > 0 ? (
            <div className="border-t border-[var(--border-subtle)] pt-3">
              <p className="text-[13px] font-bold uppercase tracking-wide text-[var(--ink-muted)]">
                Cited places
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {Array.from(
                  new Map(reply.citations.map((c) => [c.placeId, c.placeName])).entries()
                ).map(([id, name]) => (
                  <Link
                    key={id}
                    href={`/places/${id}`}
                    className="rounded-full border border-[var(--border)] bg-[var(--cream)] px-3 py-1 text-[13px] font-semibold text-[var(--maroon)] hover:underline"
                  >
                    {name}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}
