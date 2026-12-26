"use client";

import { useState } from "react";
import { AlertTriangle, ExternalLink, Loader2, PhoneCall, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OfficialStatusPill, type OfficialStatus } from "@/components/ui/official-source-bar";

interface SearchHit {
  id: string;
  feature: string;
  title: string;
  text: string;
  source_url: string;
  publisher: string;
  checked_at: string | null;
  status: OfficialStatus;
  score: number;
}

interface SearchResponse {
  found: boolean;
  available?: boolean;
  message?: string;
  results: SearchHit[];
  emergency_override?: { matched: boolean; number?: string; keyword?: string };
}

export function RuleSearchBar({
  placeholder = "Ask about a rule in English, Hindi, Marathi, or Hinglish…",
}: {
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [resp, setResp] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    setLoading(true);
    setError(null);
    setResp(null);
    try {
      const r = await fetch("/api/ml/rules-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, top_k: 3 }),
      });
      const data = (await r.json()) as SearchResponse & { error?: { message: string } };
      if (!r.ok && !data.emergency_override) {
        setError(data.error?.message || data.message || "Search is temporarily unavailable.");
      } else {
        setResp(data);
      }
    } catch {
      setError("Could not reach rule search right now. Browse the official sections below.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Search official rules"
      className="space-y-3 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-[var(--text)]">
          Search official rules (multilingual E5 embeddings — verbatim passages only)
        </h2>
        <span className="text-[12px] text-[var(--muted)]">96 fetched official passages</span>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label="Search official rules"
          className="min-h-[44px] flex-1 rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 text-[15px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        />
        <Button type="submit" variant="primary" disabled={loading || query.trim().length < 2}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
          Search
        </Button>
      </form>

      {resp?.emergency_override?.matched && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--emergency)] bg-[var(--emergency)]/20 p-4 text-[15px] text-[var(--text)]"
        >
          <span className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-5 w-5 text-[#F28B82]" aria-hidden="true" />
            Emergency detected (&ldquo;{resp.emergency_override.keyword}&rdquo;) — call 112 now.
          </span>
          <a
            href="tel:112"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[var(--emergency)] px-4 font-semibold text-[#F4EFE6]"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Call 112
          </a>
        </div>
      )}

      {error && (
        <p role="status" className="text-[14px] text-[var(--pending)]">
          {error}
        </p>
      )}

      {resp && !resp.found && (
        <p role="status" className="text-[14px] text-[var(--muted)]">
          {resp.message || "No matching official passage found above the confidence threshold."}
        </p>
      )}

      {resp?.found && resp.results.length > 0 && (
        <ul className="space-y-3">
          {resp.results.map((hit) => (
            <li
              key={hit.id}
              className="space-y-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg)]/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[15px] font-semibold text-[var(--text)]">{hit.title}</p>
                <div className="flex items-center gap-2">
                  <OfficialStatusPill status={hit.status} />
                  <span className="text-[12px] tabular-nums text-[var(--muted)]">
                    score {hit.score.toFixed(2)}
                  </span>
                </div>
              </div>
              <p className="text-[14px] leading-relaxed text-[var(--muted)]">{hit.text}</p>
              <a
                href={hit.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent)] underline"
              >
                {hit.publisher}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
