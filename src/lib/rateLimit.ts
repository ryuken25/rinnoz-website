import 'server-only';

/**
 * Sliding-window rate limiting for the public write endpoints.
 *
 * ## Known limitation — read before relying on this
 *
 * The counters live in the process memory of one serverless instance. On Vercel
 * every concurrent instance keeps its own map and instances are recycled
 * freely, so the effective limit is `limit x instances` and it resets whenever
 * a cold start happens. This raises the cost of casual abuse; it is **not** a
 * defence against a distributed flood.
 *
 * What it does fix versus the previous inline `Map`: entries now expire and the
 * map is swept and capped, so a stream of unique IPs can no longer grow it
 * without bound for the lifetime of the instance.
 *
 * Making this real means a shared store. The signature is deliberately narrow
 * (`key` in, decision out) so swapping the body for Redis/Postgres — or making
 * it async — touches only this file and the two `await`-free call sites. A
 * shared counter was left out on purpose: the Supabase client here is a
 * PostgREST wrapper that is due to be replaced by Neon, and a per-request write
 * to it would add a network round trip to the hot path plus a coupling that has
 * to be unwound during that migration.
 */

export type RateLimitOptions = {
  /** Requests allowed inside the window. */
  limit: number;
  windowMs: number;
};

export type RateLimitResult = {
  ok: boolean;
  limit: number;
  remaining: number;
  /** Epoch ms at which the oldest hit in the window falls out. */
  resetAt: number;
  retryAfterSeconds: number;
};

type Bucket = { hits: number[]; expiresAt: number };

/** Hard ceiling on tracked keys, so a spray of unique IPs cannot exhaust memory. */
const MAX_TRACKED_KEYS = 5_000;
const SWEEP_INTERVAL_MS = 60_000;

type RateLimitStore = { buckets: Map<string, Bucket>; lastSweep: number };

const globalStore = globalThis as typeof globalThis & { __rinnozRateLimit?: RateLimitStore };

/** Survives dev hot-reload; in production it is a plain module-level map. */
const store: RateLimitStore = (globalStore.__rinnozRateLimit ??= { buckets: new Map(), lastSweep: 0 });

function sweep(now: number) {
  if (now - store.lastSweep < SWEEP_INTERVAL_MS && store.buckets.size <= MAX_TRACKED_KEYS) return;
  store.lastSweep = now;
  const expired: string[] = [];
  store.buckets.forEach((bucket, key) => {
    if (bucket.expiresAt <= now) expired.push(key);
  });
  for (const key of expired) store.buckets.delete(key);
  if (store.buckets.size <= MAX_TRACKED_KEYS) return;
  // Still over budget after expiry: drop the entries closest to expiring.
  const byExpiry = Array.from(store.buckets.entries()).sort((a, b) => a[1].expiresAt - b[1].expiresAt);
  for (const [key] of byExpiry.slice(0, store.buckets.size - MAX_TRACKED_KEYS)) {
    store.buckets.delete(key);
  }
}

export function checkRateLimit(key: string, { limit, windowMs }: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const previous = store.buckets.get(key);
  const hits = (previous?.hits ?? []).filter((at) => now - at < windowMs);
  const oldest = hits[0] ?? now;
  const resetAt = oldest + windowMs;

  if (hits.length >= limit) {
    // Refused requests are not recorded, so a client that backs off recovers on
    // schedule instead of extending its own lockout.
    store.buckets.set(key, { hits, expiresAt: resetAt });
    return {
      ok: false,
      limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  }

  hits.push(now);
  store.buckets.set(key, { hits, expiresAt: hits[0] + windowMs });
  return { ok: true, limit, remaining: limit - hits.length, resetAt, retryAfterSeconds: 0 };
}

/**
 * Best-effort client identity. Behind Vercel the leftmost `x-forwarded-for`
 * entry is the real client; header values are attacker-controlled in general,
 * which is another reason this is a speed bump rather than a control.
 */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const first = forwarded?.split(',')[0]?.trim();
  return first || req.headers.get('x-real-ip')?.trim() || 'local';
}

/** Namespaces a bucket so two endpoints cannot consume each other's budget. */
export function rateLimitKey(scope: string, req: Request) {
  return `${scope}:${clientIp(req)}`;
}
