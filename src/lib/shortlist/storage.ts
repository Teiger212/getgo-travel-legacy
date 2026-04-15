import { shortlistStateSchema } from "@/lib/schemas/shortlist"

export interface ShortlistItem {
  id: string
  slug: string
  productType: "cruise" | "tour"
  savedAt: number
}

export interface ShortlistState {
  items: ShortlistItem[]
  locale: "en" | "vi" | "zh" | "ko" | "ja"
  version: 1
}

export const KEY = "getgo.shortlist.v1"
export const COOKIE_NAME = "getgo_shortlist_v1"
export const COOKIE_MAX_AGE = 60 * 24 * 60 * 60 // 60 days in seconds
export const MAX_ITEMS = 30

export const DEFAULT_STATE: ShortlistState = { items: [], locale: "en", version: 1 }

function canAccessStorage(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined"
}

// --- Module-level store for useSyncExternalStore ---
// React requires snapshot stability: two calls with no intervening change must
// return the same reference, or the hook loops. Cache the parsed state keyed
// on the raw localStorage string — cheap equality check, stable reference.
// Use a `dirty` flag (not null) for invalidation: `null` is a legitimate raw
// value (cleared storage), so we can't use it as a sentinel.
const listeners = new Set<() => void>()
let cachedRaw: string | null = null
let cachedState: ShortlistState = DEFAULT_STATE
let dirty = true

function emit(): void {
  dirty = true
  for (const l of listeners) l()
}

export function subscribeShortlist(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      dirty = true
      listener()
    }
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage)
  }
  return () => {
    listeners.delete(listener)
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage)
    }
  }
}

export function getShortlistSnapshot(): ShortlistState {
  if (!canAccessStorage()) return DEFAULT_STATE
  const raw = localStorage.getItem(KEY)
  if (!dirty && raw === cachedRaw) return cachedState
  dirty = false
  cachedRaw = raw
  cachedState = readShortlist()
  return cachedState
}

export function getShortlistServerSnapshot(): ShortlistState {
  return DEFAULT_STATE
}

export function readShortlist(): ShortlistState {
  if (!canAccessStorage()) return DEFAULT_STATE
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as unknown
    const result = shortlistStateSchema.safeParse(parsed)
    return result.success ? (result.data as ShortlistState) : DEFAULT_STATE
  } catch {
    return DEFAULT_STATE
  }
}

export function writeShortlist(state: ShortlistState): void {
  if (!canAccessStorage()) return
  const clamped: ShortlistState = {
    ...state,
    items: [...state.items].sort((a, b) => b.savedAt - a.savedAt).slice(0, MAX_ITEMS),
  }
  localStorage.setItem(KEY, JSON.stringify(clamped))
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : ""
  const encoded = encodeURIComponent(JSON.stringify(clamped))
  document.cookie = `${COOKIE_NAME}=${encoded}; Max-Age=${COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secure}`
  emit()
}

export function clearShortlist(): void {
  if (!canAccessStorage()) return
  localStorage.removeItem(KEY)
  document.cookie = `${COOKIE_NAME}=; Max-Age=0; Path=/; SameSite=Lax`
  emit()
}
