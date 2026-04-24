export const BEST_FOR_TAGS = [
  "couples",
  "families",
  "solo",
  "groups",
  "adventure",
  "luxury",
  "honeymoon",
  "photography",
  "culture",
  "budget",
] as const

export type BestForTag = (typeof BEST_FOR_TAGS)[number]

export function getBestForLabels(t: (key: string) => string): Record<string, string> {
  return Object.fromEntries(BEST_FOR_TAGS.map((tag) => [tag, t(`bestFor_${tag}`)]))
}

export function buildBestForFilterOptions(t: (key: string) => string) {
  return BEST_FOR_TAGS.map((tag) => ({ value: tag, label: t(`bestFor_${tag}`) }))
}
