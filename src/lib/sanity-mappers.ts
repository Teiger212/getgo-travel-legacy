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
 * by `<ProductCardDuration>` from the numeric fields. Cruises expose their
 * embarkation area via `cruiseArea` (the raw English enum value stored in
 * Sanity: "Ha Long Bay", "Lan Ha Bay", "Bai Tu Long Bay", "Mekong Delta") —
 * NOT via `regionId`, because `regions[0]` is always "halong" for all 3 Ha Long
 * variants and would mislabel Lan Ha Bay / Bai Tu Long Bay cruises.
 *
 * Translation into the active locale happens at the render site via
 * `<ProductCardCruiseAreaLabel>` which maps the raw value to the existing
 * `cruises.locationXxx` i18n keys used by the filter UI.
 */
export function mapCruiseToCard(cruise: SanityCruise, opts: MapOptions = {}): ProductCardData {
  const { imageWidth = 800, imageHeight = 500 } = opts
  return {
    id: cruise._id,
    productType: "cruise",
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
    bestFor: cruise.bestFor ?? undefined,
    highlights: cruise.highlights ?? undefined,
    cruiseArea: cruise.cruiseArea ?? undefined,
  }
}

export function mapTourToCard(
  tour: SanityTour,
  opts: MapOptions = {},
): ProductCardData & { highlights?: string[] } {
  const { imageWidth = 800, imageHeight = 500 } = opts
  return {
    id: tour._id,
    productType: "tour",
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
    highlights: tour.highlights ?? undefined,
    regionId: tour.regions?.[0] ?? undefined,
  }
}

export interface GalleryImage {
  url: string
  alt: string
  lqip?: string
}

/**
 * Builds a gallery image array from a Sanity product's mainImage + gallery fields.
 * Used by both cruise and tour detail pages to avoid duplicating the
 * urlFor().width(1200).height(800).auto("format").quality(85) chain.
 */
export function buildGalleryImages(product: {
  mainImage?: { alt?: string } | null
  gallery?: Array<{ alt?: string }> | null
  name: string
}): GalleryImage[] {
  const images: GalleryImage[] = []

  if (isSanityConfigured && product.mainImage) {
    images.push({
      url: urlFor(product.mainImage).width(1200).height(800).auto("format").quality(85).url(),
      alt: product.mainImage.alt || product.name,
      lqip: getLqip(product),
    })
  }

  if (isSanityConfigured && product.gallery) {
    for (const img of product.gallery) {
      images.push({
        url: urlFor(img).width(1200).height(800).auto("format").quality(85).url(),
        alt: img.alt || product.name,
        lqip: getLqip(img),
      })
    }
  }

  return images
}
