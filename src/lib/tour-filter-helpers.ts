/**
 * Pure filter/sort helpers for tour filtering.
 * Extracted from tour-grid.tsx for testability.
 */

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

export function matchTourPrice(selected: string[], price: number): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "under100") return price < 100
    if (f === "100to300") return price >= 100 && price <= 300
    if (f === "300plus") return price > 300
    return false
  })
}

export function matchTourBestFor(selected: string[], bestFor?: string[]): boolean {
  if (selected.length === 0) return true
  if (!bestFor) return false
  return selected.some((tag) => bestFor.includes(tag))
}

export function matchTourRegion(selected: string[], regions?: string[]): boolean {
  if (selected.length === 0) return true
  if (!regions) return false
  return selected.some((r) => regions.includes(r))
}

export type TourSortOption = "price-asc" | "price-desc" | "rating" | "duration" | "name"

export function sortTours<
  T extends { price: number; rating?: number; durationDays: number; name: string },
>(tours: T[], sort: TourSortOption): T[] {
  return [...tours].sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price
    if (sort === "price-desc") return b.price - a.price
    if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0)
    if (sort === "duration") return a.durationDays - b.durationDays
    if (sort === "name") return a.name.localeCompare(b.name)
    return 0
  })
}

type RawSearchParams = Record<string, string | string[] | undefined>

function readMulti(sp: RawSearchParams, key: string): string[] {
  const v = sp[key]
  if (!v) return []
  const raw = Array.isArray(v) ? v.join(",") : v
  return raw.split(",").filter(Boolean)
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
  const sort = (readMulti(searchParams, "sort")[0] as TourSortOption) ?? "rating"
  const selDuration = readMulti(searchParams, "duration")
  const selPrice = readMulti(searchParams, "price")
  const selBestFor = readMulti(searchParams, "bestFor")
  const selRegion = readMulti(searchParams, "region")

  const matched = tours.filter((t) => {
    if (!matchTourDuration(selDuration, t.durationDays)) return false
    if (!matchTourPrice(selPrice, t.price)) return false
    if (!matchTourBestFor(selBestFor, t.bestFor)) return false
    if (!matchTourRegion(selRegion, t.regions)) return false
    return true
  })

  const filtered = sortTours(matched, sort)
  return { filtered, totalCount: tours.length, filteredCount: filtered.length, sort }
}
