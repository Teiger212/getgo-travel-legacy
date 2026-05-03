export interface CruiseDuration {
  slug: string
  filterValue: string
  i18nKey: string
}

export const CRUISE_DURATIONS: CruiseDuration[] = [
  { slug: "1-day", filterValue: "day", i18nKey: "oneDay" },
  { slug: "2-day", filterValue: "overnight", i18nKey: "twoDay" },
  { slug: "multi-day", filterValue: "multi", i18nKey: "multiDay" },
]

export const CRUISE_DURATION_SLUGS = CRUISE_DURATIONS.map((d) => d.slug)

export function getCruiseDurationBySlug(slug: string): CruiseDuration | undefined {
  return CRUISE_DURATIONS.find((d) => d.slug === slug)
}
