"use server"

import type { TourCardData } from "@/components/tour/tour-grid"
import { tourismRegions } from "@/data/regions"
import { locales } from "@/i18n/config"
import { mapTourToCard } from "@/lib/sanity-mappers"
import { sanityFetch } from "@/sanity/lib/fetch"
import {
  TOURS_COUNT_BY_REGION_QUERY,
  TOURS_COUNT_QUERY,
  TOURS_QUERY,
  toursPaginatedByRegionQuery,
  toursPaginatedQuery,
} from "@/sanity/lib/queries"
import type { SanityTour } from "@/sanity/types"

const validLocales: readonly string[] = locales
const validRegionIds = tourismRegions.map((r) => r.id)

export async function fetchTours(start: number, end: number, locale: string, region?: string) {
  const s = typeof start === "number" && !Number.isNaN(start) ? Math.floor(start) : 0
  const e = typeof end === "number" && !Number.isNaN(end) ? Math.floor(end) : s + 23

  if (!validLocales.includes(locale)) {
    return { tours: [], totalCount: 0 }
  }

  if (region && !validRegionIds.includes(region)) {
    return { tours: [], totalCount: 0 }
  }

  const query = region ? toursPaginatedByRegionQuery(s, e) : toursPaginatedQuery(s, e)

  const params: Record<string, unknown> = {
    language: locale,
  }
  if (region) params.region = region

  const [tours, totalCount] = await Promise.all([
    sanityFetch<SanityTour[]>({
      query,
      params,
      tags: ["tour"],
    }),
    sanityFetch<number>({
      query: region ? TOURS_COUNT_BY_REGION_QUERY : TOURS_COUNT_QUERY,
      params: { language: locale, ...(region ? { region } : {}) },
      tags: ["tour"],
    }),
  ])

  const cards: TourCardData[] = (tours ?? []).map((tour) => ({
    ...mapTourToCard(tour),
    durationDays: tour.durationDays ?? 0,
    destinations: tour.destinations ?? [],
    region: tour.region ?? undefined,
    rating: tour.rating ?? 0,
    reviewCount: tour.reviewCount ?? 0,
    highlights: tour.highlights ?? [],
    bestFor: tour.bestFor ?? [],
  }))

  return { tours: cards, totalCount: totalCount ?? 0 }
}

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
    destinations: tour.destinations ?? [],
    region: tour.region ?? undefined,
    rating: tour.rating ?? 0,
    reviewCount: tour.reviewCount ?? 0,
    highlights: tour.highlights ?? [],
    bestFor: tour.bestFor ?? [],
  }))
}
