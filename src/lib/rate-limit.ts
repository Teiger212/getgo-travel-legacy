import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"

interface RateLimitOptions {
  limit: number
  windowMs: number
}

const memoryStore = new Map<string, number[]>()

function checkRateLimitInMemory(key: string, opts: RateLimitOptions): { allowed: boolean } {
  const now = Date.now()
  const windowStart = now - opts.windowMs
  const timestamps = memoryStore.get(key) ?? []
  const recent = timestamps.filter((t) => t > windowStart)

  if (recent.length >= opts.limit) {
    memoryStore.set(key, recent)
    return { allowed: false }
  }

  recent.push(now)
  memoryStore.set(key, recent)
  return { allowed: true }
}

// Lazy-init Upstash client so missing env doesn't break imports at module load.
const limiterCache = new Map<string, Ratelimit>()
let redisClient: Redis | null = null

function getRedisClient(): Redis | null {
  if (redisClient) return redisClient
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  redisClient = new Redis({ url, token })
  return redisClient
}

function getLimiter(opts: RateLimitOptions): Ratelimit | null {
  const redis = getRedisClient()
  if (!redis) return null
  // Cache one Ratelimit instance per (limit, window) pair. Call sites only use
  // 2-3 distinct configurations, so the cache stays tiny and avoids rebuilding
  // the analytics pipeline on every call.
  const cacheKey = `${opts.limit}:${opts.windowMs}`
  const cached = limiterCache.get(cacheKey)
  if (cached) return cached
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(opts.limit, `${opts.windowMs} ms`),
    analytics: true,
    prefix: "rl:getgo",
  })
  limiterCache.set(cacheKey, limiter)
  return limiter
}

/** Clear all in-memory rate-limit state. Used in tests. Does not touch Redis. */
export function resetRateLimitStore() {
  memoryStore.clear()
}

/**
 * Check whether a request should be allowed through.
 *
 * - When Upstash env vars are present, uses a Redis-backed sliding window that
 *   shares state across all Vercel regions and survives cold starts.
 * - Otherwise falls back to an in-memory Map (per-instance, best-effort).
 *
 * Returns `{ allowed: false }` for any Redis error so an outage degrades
 * toward "deny by default" rather than silently permitting abuse.
 */
export async function checkRateLimit(
  key: string,
  opts: RateLimitOptions,
): Promise<{ allowed: boolean }> {
  const limiter = getLimiter(opts)
  if (!limiter) {
    return checkRateLimitInMemory(key, opts)
  }
  try {
    const { success } = await limiter.limit(key)
    return { allowed: success }
  } catch {
    // Redis failure — fail closed to protect the form. The action handler
    // already logs the rejection and Sentry will pick up the exception path.
    return { allowed: false }
  }
}
