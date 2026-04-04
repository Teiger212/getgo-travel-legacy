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
