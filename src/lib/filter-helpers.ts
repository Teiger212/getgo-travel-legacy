/**
 * Shared filter matcher functions used by both cruise and tour filtering.
 * Domain-specific matchers (duration, location/region) stay in their respective files.
 */

/** Matches an item by price bucket. Shared across cruises and tours. */
export function matchPrice(selected: string[], price: number): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "under100") return price < 100
    if (f === "100to300") return price >= 100 && price <= 300
    if (f === "300plus") return price > 300
    return false
  })
}

/** Matches an item by bestFor tags. Shared across cruises and tours. */
export function matchBestFor(selectedTags: string[], bestFor?: string[]): boolean {
  if (selectedTags.length === 0) return true
  if (!bestFor || bestFor.length === 0) return false
  return selectedTags.some((tag) => bestFor.includes(tag))
}
