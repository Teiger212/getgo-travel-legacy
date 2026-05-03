export interface CruiseDuration {
  slug: string
  days: number
  filterValue: string
  i18nKey: string
}

export const CRUISE_DURATIONS: CruiseDuration[] = [
  { slug: "1-day", days: 1, filterValue: "day", i18nKey: "oneDay" },
  { slug: "2-day", days: 2, filterValue: "overnight", i18nKey: "twoDay" },
  { slug: "3-day", days: 3, filterValue: "multi", i18nKey: "threeDay" },
  { slug: "4-day", days: 4, filterValue: "multi", i18nKey: "fourDay" },
]

export const CRUISE_DURATION_SLUGS = CRUISE_DURATIONS.map((d) => d.slug)

export function getCruiseDurationBySlug(slug: string): CruiseDuration | undefined {
  return CRUISE_DURATIONS.find((d) => d.slug === slug)
}
