import { NextResponse } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const globalForLimit = globalThis as typeof globalThis & {
  __safarGoDhruvRateBuckets?: Map<string, Bucket>;
};

// ponytail: Single-instance in-memory sliding window (sufficient for single-node/dev).
// Upgrade trigger: >1 serverless instance or abusive traffic -> replace Map with Upstash Redis / Cloudflare KV.
function getStore(): Map<string, Bucket> {
  if (!globalForLimit.__safarGoDhruvRateBuckets) {
    globalForLimit.__safarGoDhruvRateBuckets = new Map<string, Bucket>();
  }
  return globalForLimit.__safarGoDhruvRateBuckets;
}

export function getClientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? (forwarded.split(",")[0]?.trim() || "unknown") : "local";
  return `${scope}:${ip}`;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  headers: Record<string, string>;
}

export function checkRateLimit(
  request: Request,
  scope: string,
  limit = 60,
  windowMs = 60_000,
): RateLimitResult {
  const store = getStore();
  const now = Date.now();
  const key = getClientKey(request, scope);

  if (store.size > 2000) {
    for (const [k, b] of store.entries()) {
      if (b.resetAt <= now) store.delete(k);
    }
  }

  const existing = store.get(key);
  let bucket: Bucket;
  if (!existing || existing.resetAt <= now) {
    bucket = { count: 1, resetAt: now + windowMs };
    store.set(key, bucket);
  } else {
    bucket = { count: existing.count + 1, resetAt: existing.resetAt };
    store.set(key, bucket);
  }

  const allowed = bucket.count <= limit;
  const remaining = Math.max(0, limit - bucket.count);
  const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

  return {
    allowed,
    limit,
    remaining,
    resetAt: bucket.resetAt,
    headers: {
      "X-RateLimit-Limit": String(limit),
      "X-RateLimit-Remaining": String(remaining),
      "X-RateLimit-Reset": String(Math.ceil(bucket.resetAt / 1000)),
      ...(allowed ? {} : { "Retry-After": String(retryAfterSec) }),
    },
  };
}

export function rateLimitResponse(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    {
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests. Please wait a moment and try again.",
      },
    },
    { status: 429, headers: result.headers },
  );
}
