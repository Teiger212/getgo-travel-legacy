import { matchBestFor, matchPrice } from "@/lib/filter-helpers"
import type { RawSearchParams } from "@/lib/types"
import { readMultiParam } from "@/lib/utils"

export { matchBestFor, matchPrice }

export const CRUISE_FILTER_KEYS = ["duration", "rating", "location", "price", "bestFor"] as const

/**
 * durationDays buckets (days, not nights):
 *   - "day":       === 1 (day trip, 0 nights)
 *   - "overnight": === 2 (1 night)
 *   - "multi":     >= 3  (2+ nights)
 */
export function matchDuration(selected: string[], durationDays?: number | null): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "day") return durationDays == null || durationDays === 1
    if (f === "overnight") return durationDays === 2
    if (f === "multi") return durationDays != null && durationDays >= 3
    return false
  })
}

// URL param stays `?location=` for inbound-link compatibility even though the
// underlying CruiseCardData field is `cruiseArea`.
export function matchCruiseArea(selected: string[], cruiseArea?: string): boolean {
  if (selected.length === 0) return true
  const lower = (cruiseArea || "").toLowerCase()
  return selected.some((f) => {
    if (f === "halong") return lower.includes("ha long") || lower.includes("halong")
    if (f === "lanha") return lower.includes("lan ha")
    if (f === "baitulong") return lower.includes("bai tu long")
    if (f === "mekong") return lower.includes("mekong")
    return false
  })
}

export function matchRating(selected: string[], rating?: number): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "4plus") return rating != null && rating >= 4
    if (f === "4.5plus") return rating != null && rating >= 4.5
    return false
  })
}

export const CRUISE_SORT_OPTIONS = ["price-asc", "price-desc", "rating", "name"] as const
export type SortOption = (typeof CRUISE_SORT_OPTIONS)[number]

function isCruiseSortOption(value: string): value is SortOption {
  return (CRUISE_SORT_OPTIONS as readonly string[]).includes(value)
}

export function sortCruises<T extends { price: number; rating?: number; name: string }>(
  items: T[],
  sort: SortOption,
): T[] {
  return [...items].sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price
    if (sort === "price-desc") return b.price - a.price
    if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0)
    if (sort === "name") return a.name.localeCompare(b.name)
    return 0
  })
}

export interface CruiseFilterInput {
  price: number
  rating?: number
  name: string
  durationDays: number
  cruiseArea?: string
  bestFor?: string[]
}

export function filterAndSortCruises<T extends CruiseFilterInput>(
  cruises: T[],
  searchParams: RawSearchParams,
): { filtered: T[]; totalCount: number; filteredCount: number; sort: SortOption } {
  const rawSort = readMultiParam(searchParams, "sort")[0]
  const sort: SortOption = rawSort && isCruiseSortOption(rawSort) ? rawSort : "rating"
  const selDuration = readMultiParam(searchParams, "duration")
  const selRating = readMultiParam(searchParams, "rating")
  const selLocation = readMultiParam(searchParams, "location")
  const selPrice = readMultiParam(searchParams, "price")
  const selBestFor = readMultiParam(searchParams, "bestFor")

  const matched = cruises.filter((c) => {
    if (!matchDuration(selDuration, c.durationDays)) return false
    if (!matchCruiseArea(selLocation, c.cruiseArea)) return false
    if (!matchRating(selRating, c.rating)) return false
    if (!matchPrice(selPrice, c.price)) return false
    if (!matchBestFor(selBestFor, c.bestFor)) return false
    return true
  })

  const filtered = sortCruises(matched, sort)
  return { filtered, totalCount: cruises.length, filteredCount: filtered.length, sort }
}
