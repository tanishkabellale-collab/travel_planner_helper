// ponytail: In-memory sliding-window rate limiter for Phase 1 single-node demo/dev.
// Upgrade trigger: multi-region serverless deployment on Vercel — replace with Upstash/KV store.

interface Bucket {
  timestamps: number[];
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __travelerlyRateLimit?: Map<string, Bucket>;
};

const buckets =
  globalForRateLimit.__travelerlyRateLimit ??
  (globalForRateLimit.__travelerlyRateLimit = new Map<string, Bucket>());

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export function checkRateLimit(
  key: string,
  maxRequests = 8,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = buckets.get(key) ?? { timestamps: [] };
  const recent = existing.timestamps.filter((ts) => ts > cutoff);

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, { timestamps: recent });
    return {
      allowed: false,
      retryAfterSeconds,
      remaining: 0,
    };
  }

  recent.push(now);
  buckets.set(key, { timestamps: recent });

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, maxRequests - recent.length),
  };
}

export function resetRateLimitForTests(): void {
  buckets.clear();
}
