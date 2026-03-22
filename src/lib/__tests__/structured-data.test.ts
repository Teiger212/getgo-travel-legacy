import { describe, expect, it } from "vitest"
import {
  generateOrganizationJsonLd,
  generateTourProductJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/structured-data"
import type { SanityCruise } from "@/sanity/types"

const mockCruise = {
  name: "Test Cruise",
  slug: "test-cruise",
  description: "A beautiful test cruise",
  price: 100,
  rating: 4.5,
  reviewCount: 10,
  itinerary: [{ dayTitle: "Day 1: Arrival" }, { dayTitle: "Day 2: Kayaking" }],
} as unknown as SanityCruise

describe("generateOrganizationJsonLd()", () => {
  it("has @type TravelAgency", () => {
    const result = generateOrganizationJsonLd()
    expect(result["@type"]).toBe("TravelAgency")
  })

  it("has @context https://schema.org", () => {
    const result = generateOrganizationJsonLd()
    expect(result["@context"]).toBe("https://schema.org")
  })

  it("has name GetGo Travel", () => {
    const result = generateOrganizationJsonLd()
    expect(result.name).toBe("GetGo Travel")
  })

  it("description frames as Vietnam travel agency", () => {
    const result = generateOrganizationJsonLd()
    expect(result.description).toContain("Vietnam")
    expect(result.description).not.toContain("Ha Long Bay cruise booking agency")
  })
})

describe("generateWebSiteJsonLd()", () => {
  it("has @type WebSite", () => {
    const result = generateWebSiteJsonLd()
    expect(result["@type"]).toBe("WebSite")
  })

  it("has name GetGo Travel", () => {
    const result = generateWebSiteJsonLd()
    expect(result.name).toBe("GetGo Travel")
  })

  it("has @context https://schema.org", () => {
    const result = generateWebSiteJsonLd()
    expect(result["@context"]).toBe("https://schema.org")
  })

  it("description frames as Vietnam travel agency", () => {
    const result = generateWebSiteJsonLd()
    expect(result.description).toContain("Vietnam")
  })
})

describe("generateTourProductJsonLd()", () => {
  it("has @type TouristTrip", () => {
    const result = generateTourProductJsonLd(mockCruise, "en")
    expect(result["@type"]).toBe("TouristTrip")
  })

  it("en locale URL has no locale prefix", () => {
    const result = generateTourProductJsonLd(mockCruise, "en")
    expect(result.url).toBe("https://getgotravel.com.vn/cruises/test-cruise")
  })

  it("vi locale URL contains /vi/cruises/", () => {
    const result = generateTourProductJsonLd(mockCruise, "vi")
    expect(result.url).toContain("/vi/cruises/")
  })

  it("includes aggregateRating when rating is set", () => {
    const result = generateTourProductJsonLd(mockCruise, "en")
    expect(result.aggregateRating).toBeDefined()
    expect(result.aggregateRating?.["@type"]).toBe("AggregateRating")
  })

  it("itinerary has correct number of items", () => {
    const result = generateTourProductJsonLd(mockCruise, "en")
    expect(result.itinerary.numberOfItems).toBe(2)
  })
})
