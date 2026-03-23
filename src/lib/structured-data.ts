import { BASE_URL } from "@/lib/constants"
import type { SanityCruise, SanityTour } from "@/sanity/types"

const ORGANIZATION = {
  name: "GetGo Travel",
  url: BASE_URL,
  email: "info@getgotravel.com",
  telephone: "+84-862-522-029",
  address: {
    "@type": "PostalAddress",
    streetAddress: "17D Hang Da",
    addressLocality: "Hoan Kiem, Hanoi",
    addressCountry: "VN",
  },
}

/**
 * TravelAgency schema — not supported by next-seo's OrganizationJsonLd
 * (which only accepts "Organization" | "OnlineStore").
 * Render via `<JsonLdScript>` from next-seo.
 */
export function generateOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    ...ORGANIZATION,
    description:
      "Vietnam travel agency based in Hanoi. Curated Ha Long Bay cruises, guided tours, and travel experiences across Vietnam — personally vetted by a local team since 2023.",
    foundingDate: "2023",
    founder: [
      { "@type": "Person", name: "Hinh Dang" },
      { "@type": "Person", name: "Trang Dang" },
    ],
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "5.0",
      bestRating: "5",
      ratingCount: "500",
      reviewCount: "500",
    },
    sameAs: [
      "https://www.tripadvisor.com/Attraction_Review-g293924-d27276157-Reviews-GetGo_Travel-Hanoi.html",
    ],
  }
}

/**
 * WebSite schema — no dedicated next-seo component.
 * Render via `<JsonLdScript>` from next-seo.
 */
export function generateWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "GetGo Travel",
    url: BASE_URL,
    description:
      "Discover Vietnam with GetGo Travel — curated Ha Long Bay cruises, guided tours, and multi-destination experiences with transparent pricing and local expertise.",
    publisher: {
      "@type": "Organization",
      name: "GetGo Travel",
    },
  }
}

/**
 * TouristTrip schema — not supported by next-seo (no TouristTripJsonLd).
 * Render via `<JsonLdScript>` from next-seo.
 */
export function generateTourProductJsonLd(cruise: SanityCruise, locale: string) {
  const url =
    locale === "en"
      ? `${BASE_URL}/cruises/${cruise.slug}`
      : `${BASE_URL}/${locale}/cruises/${cruise.slug}`

  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: cruise.name,
    description: cruise.description,
    url,
    touristType: "Leisure",
    provider: {
      "@type": "TravelAgency",
      name: ORGANIZATION.name,
      url: ORGANIZATION.url,
    },
    offers: {
      "@type": "Offer",
      price: cruise.price,
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url,
    },
    ...(cruise.rating && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: cruise.rating,
        bestRating: 5,
        ratingCount: cruise.reviewCount || 1,
      },
    }),
    itinerary: {
      "@type": "ItemList",
      numberOfItems: cruise.itinerary?.length ?? 0,
      itemListElement:
        cruise.itinerary?.map((day, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: day.dayTitle,
        })) ?? [],
    },
    touristDestination: {
      "@type": "TouristDestination",
      name: "Ha Long Bay",
      description: "UNESCO World Heritage Site in northeastern Vietnam",
      geo: {
        "@type": "GeoCoordinates",
        latitude: 20.9101,
        longitude: 107.1839,
      },
    },
  }
}

/**
 * TouristTrip schema for tours — distinct from cruise version.
 * Render via `<JsonLdScript>` from next-seo.
 */
export function generateTourJsonLd(tour: SanityTour, locale: string) {
  const url =
    locale === "en"
      ? `${BASE_URL}/tours/${tour.slug}`
      : `${BASE_URL}/${locale}/tours/${tour.slug}`

  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.name,
    description: tour.description,
    url,
    touristType: "Leisure",
    provider: {
      "@type": "TravelAgency",
      name: ORGANIZATION.name,
      url: ORGANIZATION.url,
    },
    offers: {
      "@type": "Offer",
      price: tour.price,
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url,
    },
    ...(tour.rating && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: tour.rating,
        bestRating: 5,
        ratingCount: tour.reviewCount || 1,
      },
    }),
    itinerary: {
      "@type": "ItemList",
      numberOfItems: tour.itinerary?.length ?? 0,
      itemListElement:
        tour.itinerary?.map((day, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: day.title,
        })) ?? [],
    },
  }
}
