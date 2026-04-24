import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { toBcp47 } from "@/lib/constants"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format an ISO date string as a long-form date in the given locale
 * (e.g. "March 27, 2026"). Used by article and review timestamps.
 */
export function formatLongDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(toBcp47(locale), {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

export function pickRandomFeaturedCard<T>(arr: T[] | null | undefined): T | null {
  if (!arr?.length) return null
  return arr[Math.floor(Math.random() * arr.length)]
}

export function readMultiParam(
  sp: Record<string, string | string[] | undefined>,
  key: string,
): string[] {
  const v = sp[key]
  if (!v) return []
  const raw = Array.isArray(v) ? v.join(",") : v
  return raw.split(",").filter(Boolean)
}

// Sanity typegen emits the asset metadata as `{}`, so narrow `lqip` here
// instead of casting at every call site.
export function getLqip(obj: unknown): string | undefined {
  if (obj && typeof obj === "object" && "lqip" in obj && typeof obj.lqip === "string") {
    return obj.lqip
  }
  return undefined
}
