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
    duration: cruise.duration,
    price: cruise.price,
    rating: cruise.rating,
    reviewCount: cruise.reviewCount,
    description: cruise.description,
    badge: cruise.badge,
    bestFor: cruise.bestFor,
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
    duration: tour.duration,
    price: tour.price,
    rating: tour.rating,
    reviewCount: tour.reviewCount,
    description: tour.description,
    badge: tour.badge,
    highlights: tour.highlights,
  }
}
