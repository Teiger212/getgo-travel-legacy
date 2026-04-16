"use server"

import type { TourCardData } from "@/components/tour/tour-grid"
import { locales } from "@/i18n/config"
import { mapTourToCard } from "@/lib/sanity-mappers"
import { sanityFetch } from "@/sanity/lib/fetch"
import { TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityTour } from "@/sanity/types"

const validLocales: readonly string[] = locales

export async function fetchAllTours(locale: string): Promise<TourCardData[]> {
  if (!validLocales.includes(locale)) return []

  const tours = await sanityFetch<SanityTour[]>({
    query: TOURS_QUERY,
    params: { language: locale },
    tags: ["tour"],
  })

  return (tours ?? []).map((tour) => ({
    ...mapTourToCard(tour),
    durationDays: tour.durationDays ?? 0,
    regions: tour.regions ?? undefined,
    rating: tour.rating ?? 0,
    reviewCount: tour.reviewCount ?? 0,
    highlights: tour.highlights ?? [],
    bestFor: tour.bestFor ?? [],
  }))
}
