import type { ProductCardData } from "@/components/shared/product-card"
import { getLqip } from "@/lib/utils"
import { isSanityConfigured } from "@/sanity/lib/client"
import { urlFor } from "@/sanity/lib/image"
import type { SanityCruise, SanityTour } from "@/sanity/types"

interface MapOptions {
  imageWidth?: number
  imageHeight?: number
}

export function mapCruiseToCard(cruise: SanityCruise, opts: MapOptions = {}): ProductCardData {
  const { imageWidth = 800, imageHeight = 500 } = opts
  return {
    name: cruise.name,
    slug: cruise.slug,
    isTopPick: cruise.isTopPick ?? false,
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
    duration: cruise.duration ?? "",
    price: cruise.price ?? 0,
    rating: cruise.rating ?? undefined,
    reviewCount: cruise.reviewCount ?? undefined,
    description: cruise.description ?? "",
    badge: cruise.badge ?? undefined,
    bestFor: cruise.bestFor ?? undefined,
    highlights: cruise.highlights ?? undefined,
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
    isTopPick: tour.isTopPick ?? false,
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
    duration: tour.duration ?? "",
    price: tour.price ?? 0,
    rating: tour.rating ?? undefined,
    reviewCount: tour.reviewCount ?? undefined,
    description: tour.description ?? "",
    badge: tour.badge ?? undefined,
    highlights: tour.highlights ?? undefined,
  }
}
