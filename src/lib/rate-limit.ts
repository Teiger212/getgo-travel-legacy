/**
 * Simple in-memory sliding-window rate limiter.
 *
 * Limitation: Vercel serverless instances don't share memory, so each cold
 * start gets a fresh window. This catches casual abuse (form spam, curl loops)
 * but not distributed attacks. Acceptable for v1 launch.
 */

const store = new Map<string, number[]>()

interface RateLimitOptions {
  /** Max requests allowed within the window */
  limit: number
  /** Window size in milliseconds */
  windowMs: number
}

/** Clear all rate limit state. Used in tests. */
export function resetRateLimitStore() {
  store.clear()
}

export function checkRateLimit(key: string, opts: RateLimitOptions): { allowed: boolean } {
  const now = Date.now()
  const windowStart = now - opts.windowMs

  const timestamps = store.get(key) ?? []
  const recent = timestamps.filter((t) => t > windowStart)

  if (recent.length >= opts.limit) {
    store.set(key, recent)
    return { allowed: false }
  }

  recent.push(now)
  store.set(key, recent)
  return { allowed: true }
}
