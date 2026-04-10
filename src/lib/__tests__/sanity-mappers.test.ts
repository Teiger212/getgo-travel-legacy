import { describe, expect, it, vi } from "vitest"
import type { SanityCruise, SanityTour } from "@/sanity/types"

// Mock isSanityConfigured as false so image URLs fall back to placeholders
vi.mock("@/sanity/lib/client", () => ({
  isSanityConfigured: false,
  client: null,
}))

// Must import after vi.mock
const { mapCruiseToCard, mapTourToCard } = await import("@/lib/sanity-mappers")

const baseCruise = {
  _id: "cruise-1",
  name: "Ha Long Bay 2-Day Cruise",
  slug: "ha-long-bay-2-day",
  durationDays: 2,
  durationNights: 1,
  cruiseArea: "Ha Long Bay",
  regions: ["halong"],
  isTopPick: false,
  price: 199,
  rating: 4.7,
  reviewCount: 82,
  description: "A beautiful cruise through Ha Long Bay.",
  badge: "Best Seller",
  groupSize: "Max 40 guests",
  bestFor: ["couples", "families"],
  highlights: ["Kayaking", "Cave exploration"],
  mainImage: {
    _type: "image",
    asset: { _ref: "image-Tb9Ew8CXIwaY6R1kjMvI0uRR-2000x3000-jpg", _type: "reference" },
  },
} as unknown as SanityCruise

const baseTour = {
  _id: "tour-1",
  name: "Northern Vietnam Explorer",
  slug: "northern-vietnam-explorer",
  durationDays: 8,
  durationNights: 7,
  regions: ["northeast"],
  isTopPick: false,
  price: 850,
  rating: 4.9,
  reviewCount: 35,
  description: "Explore northern Vietnam in 8 days.",
  badge: "Popular",
  highlights: ["Ha Giang Loop", "Bac Ha Market"],
  mainImage: {
    _type: "image",
    asset: { _ref: "image-Xb2Fw9DYJxbZ7S2lkNwJ1vSS-1600x2400-jpg", _type: "reference" },
  },
} as unknown as SanityTour

describe("mapCruiseToCard()", () => {
  it("maps name, slug, durationDays/Nights, price correctly", () => {
    const card = mapCruiseToCard(baseCruise)
    expect(card.name).toBe("Ha Long Bay 2-Day Cruise")
    expect(card.slug).toBe("ha-long-bay-2-day")
    expect(card.durationDays).toBe(2)
    expect(card.durationNights).toBe(1)
    expect(card.price).toBe(199)
  })

  it("maps cruiseArea as raw display string (not regionId)", () => {
    const card = mapCruiseToCard(baseCruise)
    expect(card.cruiseArea).toBe("Ha Long Bay")
    // Cruises must NOT populate regionId — all 3 Ha Long variants share "halong"
    // which would mislabel Lan Ha / Bai Tu Long cards as "Ha Long Bay".
    expect(card.regionId).toBeUndefined()
  })

  it("maps rating and reviewCount", () => {
    const card = mapCruiseToCard(baseCruise)
    expect(card.rating).toBe(4.7)
    expect(card.reviewCount).toBe(82)
  })

  it("maps description, badge, bestFor, highlights", () => {
    const card = mapCruiseToCard(baseCruise)
    expect(card.description).toBe("A beautiful cruise through Ha Long Bay.")
    expect(card.badge).toBe("Best Seller")
    expect(card.bestFor).toEqual(["couples", "families"])
    expect(card.highlights).toEqual(["Kayaking", "Cave exploration"])
  })

  it("falls back to placeholder image when Sanity is not configured", () => {
    const card = mapCruiseToCard(baseCruise)
    expect(card.imageUrl).toBe("/images/cruise-placeholder.jpg")
  })

  it("falls back to placeholder when mainImage is missing", () => {
    const cruise = { ...baseCruise, mainImage: null } as unknown as SanityCruise
    const card = mapCruiseToCard(cruise)
    expect(card.imageUrl).toBe("/images/cruise-placeholder.jpg")
  })

  it("coalesces null price to 0", () => {
    const cruise = { ...baseCruise, price: null } as unknown as SanityCruise
    const card = mapCruiseToCard(cruise)
    expect(card.price).toBe(0)
  })

  it("coalesces null rating to undefined", () => {
    const cruise = { ...baseCruise, rating: null } as unknown as SanityCruise
    const card = mapCruiseToCard(cruise)
    expect(card.rating).toBeUndefined()
  })

  it("coalesces null reviewCount to undefined", () => {
    const cruise = { ...baseCruise, reviewCount: null } as unknown as SanityCruise
    const card = mapCruiseToCard(cruise)
    expect(card.reviewCount).toBeUndefined()
  })

  it("coalesces null highlights to undefined", () => {
    const cruise = { ...baseCruise, highlights: null } as unknown as SanityCruise
    const card = mapCruiseToCard(cruise)
    expect(card.highlights).toBeUndefined()
  })

  it("coalesces null bestFor to undefined", () => {
    const cruise = { ...baseCruise, bestFor: null } as unknown as SanityCruise
    const card = mapCruiseToCard(cruise)
    expect(card.bestFor).toBeUndefined()
  })
})

describe("mapTourToCard()", () => {
  it("maps name, slug, durationDays/Nights, price correctly", () => {
    const card = mapTourToCard(baseTour)
    expect(card.name).toBe("Northern Vietnam Explorer")
    expect(card.slug).toBe("northern-vietnam-explorer")
    expect(card.durationDays).toBe(8)
    expect(card.durationNights).toBe(7)
    expect(card.price).toBe(850)
  })

  it("maps rating and reviewCount", () => {
    const card = mapTourToCard(baseTour)
    expect(card.rating).toBe(4.9)
    expect(card.reviewCount).toBe(35)
  })

  it("maps description, badge, highlights", () => {
    const card = mapTourToCard(baseTour)
    expect(card.description).toBe("Explore northern Vietnam in 8 days.")
    expect(card.badge).toBe("Popular")
    expect(card.highlights).toEqual(["Ha Giang Loop", "Bac Ha Market"])
  })

  it("falls back to placeholder image when Sanity is not configured", () => {
    const card = mapTourToCard(baseTour)
    expect(card.imageUrl).toBe("/images/tour-placeholder.jpg")
  })

  it("falls back to placeholder when mainImage is missing", () => {
    const tour = { ...baseTour, mainImage: null } as unknown as SanityTour
    const card = mapTourToCard(tour)
    expect(card.imageUrl).toBe("/images/tour-placeholder.jpg")
  })

  it("coalesces null price to 0", () => {
    const tour = { ...baseTour, price: null } as unknown as SanityTour
    const card = mapTourToCard(tour)
    expect(card.price).toBe(0)
  })

  it("coalesces null rating to undefined", () => {
    const tour = { ...baseTour, rating: null } as unknown as SanityTour
    const card = mapTourToCard(tour)
    expect(card.rating).toBeUndefined()
  })
})
