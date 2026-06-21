export function matchPrice(selected: string[], price: number): boolean {
  if (selected.length === 0) return true
  // Price-on-request items (price <= 0) have no published price, so they can't be
  // bucketed — always show them rather than hiding them from a price-filtered view.
  if (!price || price <= 0) return true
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
