import { BASE_URL, DEFAULT_BRAND, DEFAULT_BRAND_CONFIG, LOCALE_TO_BCP47 } from "@/lib/constants"
import type { SanityCruise, SanityTour } from "@/sanity/types"

const ORGANIZATION = {
  name: DEFAULT_BRAND,
  url: BASE_URL,
  email: DEFAULT_BRAND_CONFIG.email,
  telephone: "+84-862-522-029",
  address: {
    "@type": "PostalAddress",
    streetAddress: "17D P. Hàng Da",
    addressLocality: "Hàng Bông, Hoàn Kiếm, Hà Nội",
    addressCountry: "VN",
  },
}

const TRIPADVISOR_URL =
  "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html"

/**
 * Wraps one or more JSON-LD entities into a single @graph object.
 * Individual entities must NOT include @context.
 */
export function buildJsonLdGraph(...entities: Record<string, unknown>[]) {
  return {
    "@context": "https://schema.org",
    "@graph": entities,
  }
}

/**
 * TravelAgency schema with @id and inLanguage.
 * Accepts optional socialLinks from Sanity siteSettings and optional rating data.
 */
export function generateOrganizationJsonLd(options?: {
  socialLinks?: { url: string }[]
  locale?: string
  ratingValue?: number | null
  ratingCount?: number | null
  bestRating?: number | null
  brandName?: string
  email?: string
}) {
  const locale = options?.locale ?? "en"

  // Filter out bare domain URLs — only include real profile URLs in sameAs
  // A bare domain is one where the path is empty or just "/" with no meaningful segments
  const isRealUrl = (url: string) => {
    try {
      const parsed = new URL(url)
      const hostname = parsed.hostname.replace("www.", "")
      const knownPlatforms = ["facebook.com", "instagram.com", "youtube.com", "tripadvisor.com"]
      if (!knownPlatforms.includes(hostname)) return true
      // For known social platforms, require a path beyond just "/"
      const pathSegments = parsed.pathname
        .replace(/^\/|\/$/g, "")
        .split("/")
        .filter(Boolean)
      return pathSegments.length > 0
    } catch {
      return false
    }
  }
  const realSocialUrls = options?.socialLinks?.map((l) => l.url).filter(isRealUrl) ?? []
  const sameAs = [...new Set([...realSocialUrls, TRIPADVISOR_URL])]

  const ratingValue = options?.ratingValue
  const ratingCount = options?.ratingCount
  const bestRating = options?.bestRating ?? 5

  // Only include aggregateRating when CMS has real data
  const aggregateRating =
    ratingValue && ratingCount
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: String(ratingValue),
            bestRating: String(bestRating),
            ratingCount: String(ratingCount),
            reviewCount: String(ratingCount),
          },
        }
      : {}

  return {
    "@type": "TravelAgency",
    "@id": `${BASE_URL}/#organization`,
    ...ORGANIZATION,
    name: options?.brandName ?? ORGANIZATION.name,
    email: options?.email ?? ORGANIZATION.email,
    description:
      "Vietnam travel agency based in Hanoi. Curated Ha Long Bay cruises, guided tours, and travel experiences across Vietnam — personally vetted by a local team since 2023.",
    foundingDate: "2023",
    founder: [
      { "@type": "Person", name: "Hinh Dang" },
      { "@type": "Person", name: "Trang Dang" },
    ],
    ...aggregateRating,
    sameAs,
    inLanguage: LOCALE_TO_BCP47[locale] ?? "en-US",
  }
}

/**
 * WebSite schema with @id, publisher reference, and inLanguage.
 */
export function generateWebSiteJsonLd(locale?: string, brandName?: string) {
  const lang = locale ?? "en"
  const brand = brandName ?? DEFAULT_BRAND
  return {
    "@type": "WebSite",
    "@id": `${BASE_URL}/#website`,
    name: brand,
    url: BASE_URL,
    description: `Discover Vietnam with ${brand} — curated Ha Long Bay cruises, guided tours, and multi-destination experiences with transparent pricing and local expertise.`,
    publisher: { "@id": `${BASE_URL}/#organization` },
    inLanguage: LOCALE_TO_BCP47[lang] ?? "en-US",
  }
}

const CRUISE_DESTINATIONS: Record<
  string,
  { name: string; description: string; lat: number; lng: number }
> = {
  "Ha Long Bay": {
    name: "Ha Long Bay",
    description: "UNESCO World Heritage Site in northeastern Vietnam",
    lat: 20.9101,
    lng: 107.1839,
  },
  "Lan Ha Bay": {
    name: "Lan Ha Bay",
    description: "Pristine bay south of Ha Long Bay with secluded beaches and fewer crowds",
    lat: 20.78,
    lng: 107.05,
  },
  "Bai Tu Long Bay": {
    name: "Bai Tu Long Bay",
    description: "Quieter extension of Ha Long Bay with untouched islands and coral reefs",
    lat: 21.0,
    lng: 107.4,
  },
  "Mekong Delta": {
    name: "Mekong Delta",
    description: "Vast waterway network in southern Vietnam with floating markets and river life",
    lat: 10.0341,
    lng: 105.7222,
  },
}

function buildCruiseDestination(cruiseArea: string) {
  const dest = CRUISE_DESTINATIONS[cruiseArea] ?? CRUISE_DESTINATIONS["Ha Long Bay"]
  return {
    "@type": "TouristDestination" as const,
    name: dest.name,
    description: dest.description,
    geo: {
      "@type": "GeoCoordinates" as const,
      latitude: dest.lat,
      longitude: dest.lng,
    },
  }
}

/**
 * Unified TouristTrip schema for both cruises and tours.
 */
export function generateTouristTripJsonLd(
  item: SanityCruise | SanityTour,
  locale: string,
  type: "cruise" | "tour",
) {
  const pathSegment = type === "cruise" ? "cruises" : "tours"
  const url =
    locale === "en"
      ? `${BASE_URL}/${pathSegment}/${item.slug}`
      : `${BASE_URL}/${locale}/${pathSegment}/${item.slug}`

  const itineraryItems =
    item.itinerary?.map((day, i) => ({
      "@type": "ListItem" as const,
      position: i + 1,
      name: (day as { title?: string }).title,
    })) ?? []

  const itineraryLength = item.itinerary?.length ?? 0

  return {
    "@type": "TouristTrip",
    "@id": `${url}/#touristtrip`,
    name: item.name,
    description: item.description,
    url,
    touristType: "Leisure",
    provider: { "@id": `${BASE_URL}/#organization` },
    offers: {
      "@type": "Offer",
      price: item.price,
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url,
    },
    ...(item.rating && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: item.rating,
        bestRating: 5,
        ratingCount: item.reviewCount || 1,
      },
    }),
    itinerary: {
      "@type": "ItemList",
      numberOfItems: itineraryLength,
      itemListElement: itineraryItems,
    },
    ...(type === "cruise"
      ? {
          touristDestination: buildCruiseDestination(
            (item as SanityCruise).cruiseArea ?? "Ha Long Bay",
          ),
        }
      : {}),
    inLanguage: LOCALE_TO_BCP47[locale] ?? "en-US",
  }
}

/** Backwards-compatible alias for cruise detail pages. */
export const generateTourProductJsonLd = (cruise: SanityCruise, locale: string) =>
  generateTouristTripJsonLd(cruise, locale, "cruise")

/** Backwards-compatible alias for tour detail pages. */
export const generateTourJsonLd = (tour: SanityTour, locale: string) =>
  generateTouristTripJsonLd(tour, locale, "tour")

/**
 * CollectionPage schema for listing pages.
 */
export function generateCollectionPageJsonLd(options: {
  name: string
  description: string
  url: string
  locale: string
  items?: { name: string; url: string }[]
}) {
  const { name, description, url, locale, items } = options
  return {
    "@type": "CollectionPage",
    "@id": `${url}/#webpage`,
    name,
    description,
    url,
    isPartOf: { "@id": `${BASE_URL}/#website` },
    ...(items && items.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            itemListElement: items.map((item, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: item.name,
              url: item.url,
            })),
          },
        }
      : {}),
    inLanguage: LOCALE_TO_BCP47[locale] ?? "en-US",
  }
}

/**
 * BlogPosting schema for blog detail pages.
 * BlogPosting is a subtype of Article — more specific, preferred by Google for blog content.
 */
export function generateArticleJsonLd(options: {
  title: string
  description?: string
  url: string
  locale: string
  datePublished?: string
  dateModified?: string
  authorName: string
  imageUrl?: string
  articleSection?: string
  authorSameAs?: string[]
  wordCount?: number
  brandName?: string
}) {
  const {
    title,
    description,
    url,
    locale,
    datePublished,
    dateModified,
    authorName,
    imageUrl,
    articleSection,
    authorSameAs,
    wordCount,
    brandName,
  } = options
  return {
    "@type": "BlogPosting",
    "@id": `${url}/#article`,
    headline: title,
    ...(description ? { description } : {}),
    url,
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(articleSection ? { articleSection } : {}),
    author: {
      "@type": "Person",
      name: authorName,
      ...(authorSameAs && authorSameAs.length > 0 ? { sameAs: authorSameAs } : {}),
    },
    publisher: {
      "@type": "Organization",
      "@id": `${BASE_URL}/#organization`,
      name: brandName ?? DEFAULT_BRAND,
      logo: { "@type": "ImageObject", url: `${BASE_URL}/images/logo.png` },
    },
    isPartOf: { "@id": `${BASE_URL}/#website` },
    ...(wordCount ? { wordCount } : {}),
    inLanguage: LOCALE_TO_BCP47[locale] ?? "en-US",
  }
}

/**
 * Person schema for team member structured data.
 * Used on the About page to build knowledge graph associations.
 */
export function generatePersonJsonLd(members: { name: string; role?: string | null }[]) {
  return members.map((member) => ({
    "@type": "Person" as const,
    name: member.name,
    ...(member.role ? { jobTitle: member.role } : {}),
  }))
}
