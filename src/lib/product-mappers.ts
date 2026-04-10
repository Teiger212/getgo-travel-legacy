import type { BaseProduct, SanityCruise, SanityImage, SanityTour } from "@/sanity/types"

export function sanityCruiseToProduct(cruise: SanityCruise): BaseProduct {
  return {
    type: "cruise",
    _id: cruise._id,
    slug: cruise.slug,
    name: cruise.name,
    description: cruise.description,
    image: cruise.mainImage as SanityImage | null,
    rating: cruise.rating,
    reviewCount: cruise.reviewCount,
    isFeatured: cruise.isFeatured,
    regions: cruise.regions,
    cruiseArea: cruise.cruiseArea,
    durationDays: cruise.durationDays,
    durationNights: cruise.durationNights,
    startingPrice: cruise.price,
    groupSize: cruise.groupSize,
  }
}

export function sanityTourToProduct(tour: SanityTour): BaseProduct {
  return {
    type: "tour",
    _id: tour._id,
    slug: tour.slug,
    name: tour.name,
    description: tour.description,
    image: tour.mainImage as SanityImage | null,
    lqip: tour.lqip,
    rating: tour.rating,
    reviewCount: tour.reviewCount,
    regions: tour.regions,
    isFeatured: tour.isFeatured,
    durationDays: tour.durationDays,
    durationNights: tour.durationNights,
    startingPrice: tour.price,
    groupSize: tour.groupSize,
  }
}
