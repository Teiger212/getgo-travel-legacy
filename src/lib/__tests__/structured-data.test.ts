import { describe, expect, it } from "vitest"
import { BASE_URL, DEFAULT_BRAND } from "@/lib/constants"
import {
  buildJsonLdGraph,
  generateArticleJsonLd,
  generateCollectionPageJsonLd,
  generateOrganizationJsonLd,
  generateTouristTripJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/structured-data"
import type { SanityCruise, SanityTour } from "@/sanity/types"

const mockCruise = {
  name: "Test Cruise",
  slug: "test-cruise",
  description: "A beautiful test cruise",
  price: 100,
  rating: 4.5,
  reviewCount: 10,
  itinerary: [{ title: "Day 1: Arrival" }, { title: "Day 2: Kayaking" }],
} as unknown as SanityCruise

const mockTour = {
  name: "Test Tour",
  slug: "test-tour",
  description: "A scenic test tour",
  price: 200,
  rating: 4.8,
  reviewCount: 25,
  itinerary: [
    { dayNumber: 1, title: "Day 1: Hanoi" },
    { dayNumber: 2, title: "Day 2: Ha Long Bay" },
  ],
} as unknown as SanityTour

describe("buildJsonLdGraph()", () => {
  it("wraps entities in @context and @graph array", () => {
    const entity = { "@type": "Organization", name: "Test" }
    const result = buildJsonLdGraph(entity)
    expect(result["@context"]).toBe("https://schema.org")
    expect(result["@graph"]).toBeInstanceOf(Array)
    expect(result["@graph"]).toHaveLength(1)
  })

  it("accepts multiple entities", () => {
    const a = { "@type": "Organization", name: "A" }
    const b = { "@type": "WebSite", name: "B" }
    const result = buildJsonLdGraph(a, b)
    expect(result["@graph"]).toHaveLength(2)
  })

  it("entities in @graph do NOT have @context", () => {
    const org = generateOrganizationJsonLd()
    const site = generateWebSiteJsonLd()
    const result = buildJsonLdGraph(org, site)
    for (const entity of result["@graph"] as Record<string, unknown>[]) {
      expect(entity).not.toHaveProperty("@context")
    }
  })
})

describe("generateOrganizationJsonLd()", () => {
  it("has @type TravelAgency", () => {
    const result = generateOrganizationJsonLd()
    expect(result["@type"]).toBe("TravelAgency")
  })

  it("does NOT have @context (handled by buildJsonLdGraph)", () => {
    const result = generateOrganizationJsonLd()
    expect(result).not.toHaveProperty("@context")
  })

  it("has @id ${BASE_URL}/#organization", () => {
    const result = generateOrganizationJsonLd()
    expect(result["@id"]).toBe(`${BASE_URL}/#organization`)
  })

  it("uses DEFAULT_BRAND when no brandName provided", () => {
    const result = generateOrganizationJsonLd()
    expect(result.name).toBe(DEFAULT_BRAND)
  })

  it("uses provided brandName when passed", () => {
    const result = generateOrganizationJsonLd({ brandName: "GetGo Travel" })
    expect(result.name).toBe("GetGo Travel")
  })

  it("description frames as Vietnam travel agency", () => {
    const result = generateOrganizationJsonLd()
    expect(result.description).toContain("Vietnam")
    expect(result.description).not.toContain("Ha Long Bay cruise booking agency")
  })

  it("default sameAs includes TripAdvisor URL", () => {
    const result = generateOrganizationJsonLd()
    expect(result.sameAs).toContain(
      "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html",
    )
  })

  it("merges socialLinks URLs with TripAdvisor when provided", () => {
    const result = generateOrganizationJsonLd({
      socialLinks: [{ url: "https://facebook.com/getgo" }, { url: "https://instagram.com/getgo" }],
    })
    expect(result.sameAs).toContain("https://facebook.com/getgo")
    expect(result.sameAs).toContain("https://instagram.com/getgo")
    expect(result.sameAs).toContain(
      "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html",
    )
  })

  it("filters out bare domain URLs from sameAs", () => {
    const result = generateOrganizationJsonLd({
      socialLinks: [
        { url: "https://facebook.com" },
        { url: "https://instagram.com" },
        { url: "https://www.facebook.com/GetGoTravel/" },
      ],
    })
    expect(result.sameAs).not.toContain("https://facebook.com")
    expect(result.sameAs).not.toContain("https://instagram.com")
    expect(result.sameAs).toContain("https://www.facebook.com/GetGoTravel/")
  })

  it("omits aggregateRating when no rating data provided", () => {
    const result = generateOrganizationJsonLd()
    expect(result).not.toHaveProperty("aggregateRating")
  })

  it("includes aggregateRating when rating data provided", () => {
    const result = generateOrganizationJsonLd({
      ratingValue: 4.8,
      ratingCount: 120,
      bestRating: 5,
    })
    expect(result.aggregateRating).toBeDefined()
    expect((result.aggregateRating as Record<string, unknown>)["@type"]).toBe("AggregateRating")
    expect((result.aggregateRating as Record<string, unknown>).ratingValue).toBe("4.8")
    expect((result.aggregateRating as Record<string, unknown>).ratingCount).toBe("120")
  })

  it("has inLanguage defaulting to en-US", () => {
    const result = generateOrganizationJsonLd()
    expect(result.inLanguage).toBe("en-US")
  })

  it("has inLanguage vi-VN when locale is vi", () => {
    const result = generateOrganizationJsonLd({ locale: "vi" })
    expect(result.inLanguage).toBe("vi-VN")
  })
})

describe("generateWebSiteJsonLd()", () => {
  it("has @type WebSite", () => {
    const result = generateWebSiteJsonLd()
    expect(result["@type"]).toBe("WebSite")
  })

  it("does NOT have @context", () => {
    const result = generateWebSiteJsonLd()
    expect(result).not.toHaveProperty("@context")
  })

  it("has @id ${BASE_URL}/#website", () => {
    const result = generateWebSiteJsonLd()
    expect(result["@id"]).toBe(`${BASE_URL}/#website`)
  })

  it("uses DEFAULT_BRAND when no brandName provided", () => {
    const result = generateWebSiteJsonLd()
    expect(result.name).toBe(DEFAULT_BRAND)
  })

  it("uses provided brandName when passed", () => {
    const result = generateWebSiteJsonLd("en", "GetGo Travel")
    expect(result.name).toBe("GetGo Travel")
  })

  it("publisher has @id reference (not inline object)", () => {
    const result = generateWebSiteJsonLd()
    expect(result.publisher).toEqual({ "@id": `${BASE_URL}/#organization` })
  })

  it("description frames as Vietnam travel agency", () => {
    const result = generateWebSiteJsonLd()
    expect(result.description).toContain("Vietnam")
    expect(result.description).toContain(DEFAULT_BRAND)
  })

  it("inLanguage is vi-VN when locale is vi", () => {
    const result = generateWebSiteJsonLd("vi")
    expect(result.inLanguage).toBe("vi-VN")
  })
})

describe("generateTouristTripJsonLd()", () => {
  it("has @type TouristTrip for cruise", () => {
    const result = generateTouristTripJsonLd(mockCruise, "en", "cruise")
    expect(result["@type"]).toBe("TouristTrip")
  })

  it("does NOT have @context", () => {
    const result = generateTouristTripJsonLd(mockCruise, "en", "cruise")
    expect(result).not.toHaveProperty("@context")
  })

  it("@id ends with /#touristtrip", () => {
    const result = generateTouristTripJsonLd(mockCruise, "en", "cruise")
    expect(result["@id"]).toMatch(/\/#touristtrip$/)
  })

  it("has inLanguage", () => {
    const result = generateTouristTripJsonLd(mockCruise, "vi", "cruise")
    expect(result.inLanguage).toBe("vi-VN")
  })

  it("en locale URL has no locale prefix", () => {
    const result = generateTouristTripJsonLd(mockCruise, "en", "cruise")
    expect(result.url).toBe(`${BASE_URL}/cruises/test-cruise`)
  })

  it("vi locale URL contains /vi/cruises/", () => {
    const result = generateTouristTripJsonLd(mockCruise, "vi", "cruise")
    expect(result.url).toContain("/vi/cruises/")
  })

  it("includes aggregateRating when rating is set", () => {
    const result = generateTouristTripJsonLd(mockCruise, "en", "cruise")
    expect(result.aggregateRating).toBeDefined()
    expect(result.aggregateRating?.["@type"]).toBe("AggregateRating")
  })

  it("itinerary has correct number of items for cruise", () => {
    const result = generateTouristTripJsonLd(mockCruise, "en", "cruise")
    expect(result.itinerary.numberOfItems).toBe(2)
  })

  it("includes touristDestination for cruises", () => {
    const result = generateTouristTripJsonLd(mockCruise, "en", "cruise")
    expect(result.touristDestination).toBeDefined()
    expect(result.touristDestination?.name).toBe("Ha Long Bay")
  })

  it("omits touristDestination for tours", () => {
    const result = generateTouristTripJsonLd(mockTour, "en", "tour")
    expect(result.touristDestination).toBeUndefined()
  })

  it("uses day.title for tour itinerary items", () => {
    const result = generateTouristTripJsonLd(mockTour, "en", "tour")
    expect(result.itinerary.itemListElement[0].name).toBe("Day 1: Hanoi")
  })

  it("provider has @id reference", () => {
    const result = generateTouristTripJsonLd(mockCruise, "en", "cruise")
    expect(result.provider).toEqual({ "@id": `${BASE_URL}/#organization` })
  })

  it("tour URL uses /tours/ path", () => {
    const result = generateTouristTripJsonLd(mockTour, "en", "tour")
    expect(result.url).toBe(`${BASE_URL}/tours/test-tour`)
  })
})

describe("generateCollectionPageJsonLd()", () => {
  it("has @type CollectionPage", () => {
    const result = generateCollectionPageJsonLd({
      name: "Cruises",
      description: "Browse cruises",
      url: `${BASE_URL}/cruises`,
      locale: "en",
    })
    expect(result["@type"]).toBe("CollectionPage")
  })

  it("@id ends with /#webpage", () => {
    const result = generateCollectionPageJsonLd({
      name: "Cruises",
      description: "Browse cruises",
      url: `${BASE_URL}/cruises`,
      locale: "en",
    })
    expect(result["@id"]).toBe(`${BASE_URL}/cruises/#webpage`)
  })

  it("isPartOf references website @id", () => {
    const result = generateCollectionPageJsonLd({
      name: "Cruises",
      description: "Browse cruises",
      url: `${BASE_URL}/cruises`,
      locale: "en",
    })
    expect(result.isPartOf).toEqual({ "@id": `${BASE_URL}/#website` })
  })

  it("mainEntity present when items provided", () => {
    const result = generateCollectionPageJsonLd({
      name: "Cruises",
      description: "Browse cruises",
      url: `${BASE_URL}/cruises`,
      locale: "en",
      items: [{ name: "Cruise A", url: `${BASE_URL}/cruises/a` }],
    })
    expect(result.mainEntity).toBeDefined()
    expect(result.mainEntity?.["@type"]).toBe("ItemList")
  })

  it("mainEntity absent when no items", () => {
    const result = generateCollectionPageJsonLd({
      name: "Cruises",
      description: "Browse cruises",
      url: `${BASE_URL}/cruises`,
      locale: "en",
    })
    expect(result.mainEntity).toBeUndefined()
  })

  it("inLanguage set correctly", () => {
    const result = generateCollectionPageJsonLd({
      name: "Cruises",
      description: "Browse cruises",
      url: `${BASE_URL}/cruises`,
      locale: "ko",
    })
    expect(result.inLanguage).toBe("ko-KR")
  })
})

describe("generateArticleJsonLd()", () => {
  it("has @type Article", () => {
    const result = generateArticleJsonLd({
      title: "Test Post",
      url: `${BASE_URL}/blog/test`,
      locale: "en",
      authorName: "John",
    })
    expect(result["@type"]).toBe("BlogPosting")
  })

  it("dateModified present when provided", () => {
    const result = generateArticleJsonLd({
      title: "Test Post",
      url: `${BASE_URL}/blog/test`,
      locale: "en",
      authorName: "John",
      dateModified: "2026-03-28T10:00:00Z",
    })
    expect(result.dateModified).toBe("2026-03-28T10:00:00Z")
  })

  it("dateModified absent when not provided", () => {
    const result = generateArticleJsonLd({
      title: "Test Post",
      url: `${BASE_URL}/blog/test`,
      locale: "en",
      authorName: "John",
    })
    expect(result).not.toHaveProperty("dateModified")
  })

  it("publisher has @id reference and logo", () => {
    const result = generateArticleJsonLd({
      title: "Test Post",
      url: `${BASE_URL}/blog/test`,
      locale: "en",
      authorName: "John",
    })
    expect(result.publisher["@id"]).toBe(`${BASE_URL}/#organization`)
    expect(result.publisher.logo["@type"]).toBe("ImageObject")
  })

  it("inLanguage set correctly", () => {
    const result = generateArticleJsonLd({
      title: "Test Post",
      url: `${BASE_URL}/blog/test`,
      locale: "ja",
      authorName: "John",
    })
    expect(result.inLanguage).toBe("ja-JP")
  })

  it("@id ends with /#article", () => {
    const result = generateArticleJsonLd({
      title: "Test Post",
      url: `${BASE_URL}/blog/test`,
      locale: "en",
      authorName: "John",
    })
    expect(result["@id"]).toBe(`${BASE_URL}/blog/test/#article`)
  })
})
