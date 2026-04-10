import type { ProductCardData } from "@/components/shared/product-card"
import { getLqip } from "@/lib/utils"
import { isSanityConfigured } from "@/sanity/lib/client"
import { urlFor } from "@/sanity/lib/image"
import type { SanityCruise, SanityTour } from "@/sanity/types"

interface MapOptions {
  imageWidth?: number
  imageHeight?: number
}

/**
 * Maps a Sanity cruise doc to the UI-shape `ProductCardData`.
 *
 * Pure function — no `t` parameter. Duration display is derived at render time
 * by `<ProductCardDuration>` from the numeric fields. Region label rendering is
 * done at render time by `<ProductCardLocationLabel>` from the raw region ID.
 * This keeps the mapper safe to call from server actions and mapper-level
 * contexts that don't have an i18n translator in scope.
 */
export function mapCruiseToCard(cruise: SanityCruise, opts: MapOptions = {}): ProductCardData {
  const { imageWidth = 800, imageHeight = 500 } = opts
  return {
    name: cruise.name,
    slug: cruise.slug,
    imageUrl:
      isSanityConfigured && cruise.mainImage
        ? urlFor(cruise.mainImage)
            .width(imageWidth)
            .height(imageHeight)
            .auto("format")
            .quality(80)
            .url()
        : "/images/cruise-placeholder.jpg",
    lqip: getLqip(cruise),
    durationDays: cruise.durationDays ?? 1,
    durationNights: cruise.durationNights,
    price: cruise.price ?? 0,
    rating: cruise.rating ?? undefined,
    reviewCount: cruise.reviewCount ?? undefined,
    description: cruise.description ?? "",
    badge: cruise.badge ?? undefined,
    isTopPick: cruise.isTopPick ?? false,
    bestFor: cruise.bestFor ?? undefined,
    highlights: cruise.highlights ?? undefined,
    regionId: cruise.regions?.[0] ?? undefined,
  }
}

export function mapTourToCard(
  tour: SanityTour,
  opts: MapOptions = {},
): ProductCardData & { highlights?: string[] } {
  const { imageWidth = 800, imageHeight = 500 } = opts
  return {
    name: tour.name,
    slug: tour.slug,
    imageUrl:
      isSanityConfigured && tour.mainImage
        ? urlFor(tour.mainImage)
            .width(imageWidth)
            .height(imageHeight)
            .auto("format")
            .quality(80)
            .url()
        : "/images/tour-placeholder.jpg",
    lqip: getLqip(tour),
    durationDays: tour.durationDays ?? 1,
    durationNights: tour.durationNights,
    price: tour.price ?? 0,
    rating: tour.rating ?? undefined,
    reviewCount: tour.reviewCount ?? undefined,
    description: tour.description ?? "",
    badge: tour.badge ?? undefined,
    isTopPick: tour.isTopPick ?? false,
    highlights: tour.highlights ?? undefined,
    regionId: tour.regions?.[0] ?? undefined,
  }
}
