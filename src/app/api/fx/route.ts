import { NextResponse } from "next/server";

const SUPPORTED = ["USD", "EUR", "GBP", "JPY", "SGD", "AED", "AUD", "CAD", "CHF", "THB"] as const;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

interface FxPayload {
  base: "INR";
  date: string;
  provider: string;
  provider_url: string;
  attribution: string;
  cached_at: string;
  rates_inr_per_unit: Record<string, number>;
}

const globalForFx = globalThis as typeof globalThis & {
  __travelerlyFxCache?: { data: FxPayload; expiresAt: number };
};

/**
 * Live daily FX rates (server-cached 6h, zero API keys required).
 * Primary: Frankfurter (ECB official reference rates, open source).
 * Fallback: ExchangeRate-API Open Access endpoint (attribution required).
 * Never invents rates — if both fail, returns 503 so user enters a rate manually.
 */
export async function GET() {
  const cached = globalForFx.__travelerlyFxCache;
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({ ...cached.data, cache_hit: true });
  }

  // 1. Primary: Frankfurter (ECB)
  try {
    const syms = SUPPORTED.filter((c) => c !== "AED").join(","); // ECB covers major currencies; AED may fall back
    const r = await fetch(`https://api.frankfurter.dev/v1/latest?base=INR&symbols=${syms}`, {
      headers: { "User-Agent": "Travelerly/1.0" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (r.ok) {
      const j = (await r.json()) as { date: string; rates: Record<string, number> };
      const inrPerUnit: Record<string, number> = {};
      for (const [code, foreignPerInr] of Object.entries(j.rates)) {
        if (foreignPerInr > 0) {
          inrPerUnit[code] = Number((1 / foreignPerInr).toFixed(4));
        }
      }
      const payload: FxPayload = {
        base: "INR",
        date: j.date,
        provider: "Frankfurter (European Central Bank reference rates)",
        provider_url: "https://frankfurter.dev/",
        attribution: "ECB reference rates via Frankfurter (open source)",
        cached_at: new Date().toISOString(),
        rates_inr_per_unit: inrPerUnit,
      };
      globalForFx.__travelerlyFxCache = { data: payload, expiresAt: Date.now() + CACHE_TTL_MS };
      return NextResponse.json({ ...payload, cache_hit: false });
    }
  } catch {
    // Fall through to open.er-api.com
  }

  // 2. Fallback: ExchangeRate-API open endpoint (requires visible attribution)
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/INR", {
      headers: { "User-Agent": "Travelerly/1.0" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (r.ok) {
      const j = (await r.json()) as {
        time_last_update_utc: string;
        rates: Record<string, number>;
      };
      const inrPerUnit: Record<string, number> = {};
      for (const code of SUPPORTED) {
        const foreignPerInr = j.rates[code];
        if (foreignPerInr && foreignPerInr > 0) {
          inrPerUnit[code] = Number((1 / foreignPerInr).toFixed(4));
        }
      }
      const parsedDate = new Date(j.time_last_update_utc);
      const dateStr = Number.isNaN(parsedDate.getTime())
        ? j.time_last_update_utc
        : parsedDate.toISOString().slice(0, 10);
      const payload: FxPayload = {
        base: "INR",
        date: dateStr,
        provider: "ExchangeRate-API (Open Access)",
        provider_url: "https://www.exchangerate-api.com",
        attribution: "Rates By Exchange Rate API",
        cached_at: new Date().toISOString(),
        rates_inr_per_unit: inrPerUnit,
      };
      globalForFx.__travelerlyFxCache = { data: payload, expiresAt: Date.now() + CACHE_TTL_MS };
      return NextResponse.json({ ...payload, cache_hit: false });
    }
  } catch {
    // Fall through to honest 503
  }

  return NextResponse.json(
    {
      error: {
        code: "FX_UNAVAILABLE",
        message: "Live reference rates could not be fetched. Enter a current rate manually below.",
      },
    },
    { status: 503 }
  );
}
