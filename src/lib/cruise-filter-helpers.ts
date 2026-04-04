/**
 * Pure filter/sort helpers for cruise filtering.
 * Extracted from use-filtered-cruises.ts for testability.
 */

export function matchDuration(selected: string[], durationNights?: number | null): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "day") return durationNights == null || durationNights === 0
    if (f === "overnight") return durationNights === 1
    if (f === "multi") return durationNights != null && durationNights >= 2
    return false
  })
}

export function matchLocation(selected: string[], location?: string): boolean {
  if (selected.length === 0) return true
  const lower = (location || "").toLowerCase()
  return selected.some((f) => {
    if (f === "halong") return lower.includes("ha long") || lower.includes("halong")
    if (f === "lanha") return lower.includes("lan ha")
    if (f === "baitulong") return lower.includes("bai tu long")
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

export function matchPrice(selected: string[], price: number): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "under100") return price < 100
    if (f === "100to300") return price >= 100 && price <= 300
    if (f === "300plus") return price > 300
    return false
  })
}

export function matchBestFor(selectedTags: string[], bestFor?: string[]): boolean {
  if (selectedTags.length === 0) return true
  if (!bestFor || bestFor.length === 0) return false
  return selectedTags.some((tag) => bestFor.includes(tag))
}

export type SortOption = "price-asc" | "price-desc" | "rating" | "name"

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
