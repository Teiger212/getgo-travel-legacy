export interface TourDuration {
  slug: string
  filterValue: string
  i18nKey: string
}

export const TOUR_DURATIONS: TourDuration[] = [
  { slug: "day-tours", filterValue: "day", i18nKey: "dayTours" },
  { slug: "short-tours", filterValue: "short", i18nKey: "shortTours" },
  { slug: "medium-tours", filterValue: "medium", i18nKey: "mediumTours" },
  { slug: "long-tours", filterValue: "long", i18nKey: "longTours" },
]

export const TOUR_DURATION_SLUGS = TOUR_DURATIONS.map((d) => d.slug)

export function getTourDurationBySlug(slug: string): TourDuration | undefined {
  return TOUR_DURATIONS.find((d) => d.slug === slug)
}
