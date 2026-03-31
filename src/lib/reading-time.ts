/**
 * Compute reading time from word count.
 * Used for blog cards (from excerpt) and detail pages (from body).
 */
export function computeReadingTime(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}
