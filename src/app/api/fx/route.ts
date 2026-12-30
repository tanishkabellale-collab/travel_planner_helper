import { type NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitResponse } from "@/features/shared-dhruv/api-rate-limit";

const SUPPORTED = ["USD", "EUR", "GBP", "JPY", "AED", "SGD", "AUD", "CAD", "CHF", "THB"] as const;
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
  __safargoFxCache?: { data: FxPayload; expiresAt: number };
};

/**
 * Live daily FX rates (server-cached 6h, zero API keys required).
 * Primary: Frankfurter (European Central Bank reference rates, open source).
 * Supplement/Fallback: ExchangeRate-API Open Access (fills AED and acts as fallback; attribution shown).
 * Never invents rates — returns 503 if both providers are unreachable.
 */
export async function GET(request: NextRequest) {
  const rl = checkRateLimit(request, "fx-rates", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  const cached = globalForFx.__safargoFxCache;
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({ ...cached.data, cache_hit: true }, { headers: rl.headers });
  }

  const inrPerUnit: Record<string, number> = {};
  let rateDate = "";
  let provider = "";
  let providerUrl = "";
  let attribution = "";

  // 1. Primary: Frankfurter (ECB official reference rates)
  try {
    const ecbSyms = SUPPORTED.filter((c) => c !== "AED").join(",");
    const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=INR&symbols=${ecbSyms}`, {
      headers: { "User-Agent": "SafarGo/1.0" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as { date: string; rates: Record<string, number> };
      for (const [code, foreignPerInr] of Object.entries(json.rates)) {
        if (foreignPerInr > 0) {
          inrPerUnit[code] = Number((1 / foreignPerInr).toFixed(4));
        }
      }
      rateDate = json.date;
      provider = "Frankfurter (European Central Bank reference rates)";
      providerUrl = "https://frankfurter.dev/";
      attribution = "ECB reference rates via Frankfurter";
    }
  } catch {
    // Continue to ExchangeRate-API open endpoint
  }

  // 2. Supplement AED (or full fallback) from ExchangeRate-API Open Access (attribution required)
  const missingAny = SUPPORTED.some((code) => !inrPerUnit[code]);
  if (missingAny) {
    try {
      const res = await fetch("https://open.er-api.com/v6/latest/INR", {
        headers: { "User-Agent": "SafarGo/1.0" },
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as {
          time_last_update_utc: string;
          rates: Record<string, number>;
        };
        for (const code of SUPPORTED) {
          const foreignPerInr = json.rates[code];
          if (!inrPerUnit[code] && foreignPerInr && foreignPerInr > 0) {
            inrPerUnit[code] = Number((1 / foreignPerInr).toFixed(4));
          }
        }
        if (!rateDate) {
          const parsed = new Date(json.time_last_update_utc);
          rateDate = Number.isNaN(parsed.getTime())
            ? json.time_last_update_utc
            : parsed.toISOString().slice(0, 10);
          provider = "ExchangeRate-API (Open Access)";
          providerUrl = "https://www.exchangerate-api.com";
          attribution = "Rates By Exchange Rate API";
        } else if (inrPerUnit.AED) {
          attribution = "ECB reference rates via Frankfurter; AED by Exchange Rate API";
        }
      }
    } catch {
      // Keep whatever ECB returned
    }
  }

  if (Object.keys(inrPerUnit).length === 0) {
    if (cached) {
      return NextResponse.json(
        { ...cached.data, cache_hit: true, stale: true },
        {
          headers: {
            ...rl.headers,
            "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400",
          },
        },
      );
    }
    return NextResponse.json(
      {
        error: {
          code: "FX_UNAVAILABLE",
          message: "Live reference rates are unavailable right now. Enter a rate manually.",
        },
      },
      { status: 503, headers: rl.headers },
    );
  }

  const payload: FxPayload = {
    base: "INR",
    date: rateDate,
    provider,
    provider_url: providerUrl,
    attribution,
    cached_at: new Date().toISOString(),
    rates_inr_per_unit: inrPerUnit,
  };
  globalForFx.__safargoFxCache = { data: payload, expiresAt: Date.now() + CACHE_TTL_MS };
  return NextResponse.json(
    { ...payload, cache_hit: false, stale: false },
    {
      headers: {
        ...rl.headers,
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=21600",
      },
    },
  );
}
