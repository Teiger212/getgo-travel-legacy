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
    featured: cruise.featured,
    duration: cruise.duration,
    startingPrice: cruise.price,
    guests: cruise.guests,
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
    region: tour.region,
    featured: tour.featured,
    duration: tour.duration,
    durationDays: tour.durationDays,
    startingPrice: tour.price,
    destinations: tour.destinations,
  }
}
