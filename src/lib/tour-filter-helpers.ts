import { matchBestFor, matchPrice } from "@/lib/filter-helpers"
import type { RawSearchParams } from "@/lib/types"
import { readMultiParam } from "@/lib/utils"

export { matchBestFor as matchTourBestFor, matchPrice as matchTourPrice }

export const TOUR_FILTER_KEYS = ["duration", "price", "bestFor", "region"] as const

export function matchTourDuration(selected: string[], durationDays: number): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "day") return durationDays <= 1
    if (f === "short") return durationDays >= 2 && durationDays <= 7
    if (f === "medium") return durationDays >= 8 && durationDays <= 14
    if (f === "long") return durationDays >= 15
    return false
  })
}

export function matchTourRegion(selected: string[], regions?: string[]): boolean {
  if (selected.length === 0) return true
  if (!regions) return false
  return selected.some((r) => regions.includes(r))
}

export const TOUR_SORT_OPTIONS = ["price-asc", "price-desc", "rating", "duration", "name"] as const
export type TourSortOption = (typeof TOUR_SORT_OPTIONS)[number]

function isTourSortOption(value: string): value is TourSortOption {
  return (TOUR_SORT_OPTIONS as readonly string[]).includes(value)
}

export function sortTours<
  T extends { price: number; rating?: number; durationDays: number; name: string },
>(tours: T[], sort: TourSortOption): T[] {
  // Price-on-request items (price <= 0) sort to the end of either price order.
  const askPrice = (p: number, dir: "asc" | "desc") =>
    p > 0 ? p : dir === "asc" ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY
  return [...tours].sort((a, b) => {
    if (sort === "price-asc") return askPrice(a.price, "asc") - askPrice(b.price, "asc")
    if (sort === "price-desc") return askPrice(b.price, "desc") - askPrice(a.price, "desc")
    if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0)
    if (sort === "duration") return a.durationDays - b.durationDays
    if (sort === "name") return a.name.localeCompare(b.name)
    return 0
  })
}

export interface TourFilterInput {
  price: number
  rating?: number
  name: string
  durationDays: number
  regions?: string[]
  bestFor?: string[]
}

export function filterAndSortTours<T extends TourFilterInput>(
  tours: T[],
  searchParams: RawSearchParams,
): { filtered: T[]; totalCount: number; filteredCount: number; sort: TourSortOption } {
  const rawSort = readMultiParam(searchParams, "sort")[0]
  const sort: TourSortOption = rawSort && isTourSortOption(rawSort) ? rawSort : "rating"
  const selDuration = readMultiParam(searchParams, "duration")
  const selPrice = readMultiParam(searchParams, "price")
  const selBestFor = readMultiParam(searchParams, "bestFor")
  const selRegion = readMultiParam(searchParams, "region")

  const matched = tours.filter((t) => {
    if (!matchTourDuration(selDuration, t.durationDays)) return false
    if (!matchPrice(selPrice, t.price)) return false
    if (!matchBestFor(selBestFor, t.bestFor)) return false
    if (!matchTourRegion(selRegion, t.regions)) return false
    return true
  })

  const filtered = sortTours(matched, sort)
  return { filtered, totalCount: tours.length, filteredCount: filtered.length, sort }
}
