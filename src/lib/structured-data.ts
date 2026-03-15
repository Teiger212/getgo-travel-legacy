import type { SanityCruise, SanityBlogPost } from "@/sanity/types"

const BASE_URL = "https://getgotravel.com.vn"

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

export function generateOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    ...ORGANIZATION,
    description:
      "Trusted Ha Long Bay cruise booking agency. Personally vetted cruises, transparent pricing, and local expertise since 2023.",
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

export function generateWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "GetGo Travel",
    url: BASE_URL,
    description:
      "Find and book personally vetted Ha Long Bay cruises with transparent pricing and local expertise.",
    publisher: {
      "@type": "Organization",
      name: "GetGo Travel",
    },
    potentialAction: {
      "@type": "SearchAction",
      target: `${BASE_URL}/cruises?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  }
}

export function generateTourProductJsonLd(
  cruise: SanityCruise,
  locale: string
) {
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
  }
}

export function generateArticleJsonLd(
  post: SanityBlogPost,
  imageUrl: string | null,
  locale: string
) {
  const url =
    locale === "en"
      ? `${BASE_URL}/blog/${post.slug}`
      : `${BASE_URL}/${locale}/blog/${post.slug}`

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    url,
    datePublished: post.publishedAt,
    author: {
      "@type": "Person",
      name: post.author?.name ?? post.authorName ?? "GetGo Travel",
    },
    publisher: {
      "@type": "Organization",
      name: "GetGo Travel",
      url: BASE_URL,
    },
    ...(imageUrl && { image: imageUrl }),
  }
}

export function generateLocalBusinessJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: ORGANIZATION.name,
    url: ORGANIZATION.url,
    email: ORGANIZATION.email,
    telephone: ORGANIZATION.telephone,
    address: ORGANIZATION.address,
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      opens: "08:00",
      closes: "22:00",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 21.0285,
      longitude: 105.8542,
    },
    priceRange: "$$",
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "5.0",
      bestRating: "5",
      ratingCount: "500",
    },
  }
}

export function generateBreadcrumbJsonLd(
  items: { name: string; url: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

export function generateFAQPageJsonLd(
  faqs: { question: string; answer: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  }
}

export function generateTouristDestinationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: "Ha Long Bay",
    description:
      "UNESCO World Heritage Site in northeastern Vietnam featuring nearly 2,000 limestone karst islands rising from emerald waters. One of the world's most spectacular seascapes.",
    url: `${BASE_URL}/destinations`,
    geo: {
      "@type": "GeoCoordinates",
      latitude: 20.9101,
      longitude: 107.1839,
    },
    containedInPlace: {
      "@type": "Country",
      name: "Vietnam",
    },
    touristType: ["Leisure", "Adventure", "Cultural"],
  }
}
