import { describe, expect, it } from "vitest"
import { sanityCruiseToProduct, sanityTourToProduct } from "@/lib/product-mappers"
import type { SanityCruise, SanityImage, SanityTour } from "@/sanity/types"

const mockImage: SanityImage = {
  _type: "image",
  asset: { _ref: "image-abc123", _type: "reference" },
}

const baseCruise = {
  _id: "cruise-1",
  slug: "ha-long-bay-cruise",
  name: "Ha Long Bay Cruise",
  description: "A cruise in Ha Long Bay.",
  mainImage: mockImage,
  rating: 4.7,
  reviewCount: 50,
  featured: true,
  isTopPick: false,
  cruiseArea: "Ha Long Bay",
  regions: ["halong"],
  durationDays: 2,
  durationNights: 1,
  price: 299,
  groupSize: "2–10",
} as unknown as SanityCruise

const baseTour = {
  _id: "tour-1",
  slug: "northern-vietnam-tour",
  name: "Northern Vietnam Tour",
  description: "An 8-day tour of northern Vietnam.",
  mainImage: mockImage,
  lqip: "data:image/png;base64,xyz",
  rating: 4.9,
  reviewCount: 30,
  regions: ["northeast", "northwest"],
  featured: false,
  isTopPick: false,
  durationDays: 8,
  durationNights: 7,
  price: 950,
  groupSize: "2-15 travelers",
} as unknown as SanityTour

describe("sanityCruiseToProduct()", () => {
  it("returns type 'cruise'", () => {
    const product = sanityCruiseToProduct(baseCruise)
    expect(product.type).toBe("cruise")
  })

  it("maps _id, slug, name", () => {
    const product = sanityCruiseToProduct(baseCruise)
    expect(product._id).toBe("cruise-1")
    expect(product.slug).toBe("ha-long-bay-cruise")
    expect(product.name).toBe("Ha Long Bay Cruise")
  })

  it("maps description, rating, reviewCount", () => {
    const product = sanityCruiseToProduct(baseCruise)
    expect(product.description).toBe("A cruise in Ha Long Bay.")
    expect(product.rating).toBe(4.7)
    expect(product.reviewCount).toBe(50)
  })

  it("maps featured, durationDays, and durationNights", () => {
    const product = sanityCruiseToProduct(baseCruise)
    expect(product.featured).toBe(true)
    expect(product.durationDays).toBe(2)
    expect(product.durationNights).toBe(1)
  })

  it("maps startingPrice from price field", () => {
    const product = sanityCruiseToProduct(baseCruise)
    expect(product.startingPrice).toBe(299)
  })

  it("maps image from mainImage", () => {
    const product = sanityCruiseToProduct(baseCruise)
    expect(product.image).toEqual(mockImage)
  })

  it("maps groupSize field", () => {
    const product = sanityCruiseToProduct(baseCruise)
    expect(product.groupSize).toBe("2–10")
  })

  it("maps cruiseArea and regions (cruise-specific where)", () => {
    const product = sanityCruiseToProduct(baseCruise)
    if (product.type === "cruise") {
      expect(product.cruiseArea).toBe("Ha Long Bay")
    }
    expect(product.regions).toEqual(["halong"])
  })

  it("handles null/undefined optional fields", () => {
    const cruise = {
      ...baseCruise,
      description: null,
      rating: null,
      reviewCount: null,
      featured: null,
      mainImage: null,
      groupSize: null,
    } as unknown as SanityCruise
    const product = sanityCruiseToProduct(cruise)
    expect(product.description).toBeNull()
    expect(product.rating).toBeNull()
    expect(product.image).toBeNull()
  })
})

describe("sanityTourToProduct()", () => {
  it("returns type 'tour'", () => {
    const product = sanityTourToProduct(baseTour)
    expect(product.type).toBe("tour")
  })

  it("maps _id, slug, name", () => {
    const product = sanityTourToProduct(baseTour)
    expect(product._id).toBe("tour-1")
    expect(product.slug).toBe("northern-vietnam-tour")
    expect(product.name).toBe("Northern Vietnam Tour")
  })

  it("maps rating, reviewCount, featured", () => {
    const product = sanityTourToProduct(baseTour)
    expect(product.rating).toBe(4.9)
    expect(product.reviewCount).toBe(30)
    expect(product.featured).toBe(false)
  })

  it("maps regions", () => {
    const product = sanityTourToProduct(baseTour)
    expect(product.regions).toEqual(["northeast", "northwest"])
  })

  it("maps durationDays and durationNights", () => {
    const product = sanityTourToProduct(baseTour)
    expect(product.durationDays).toBe(8)
    expect(product.durationNights).toBe(7)
  })

  it("maps startingPrice from price field", () => {
    const product = sanityTourToProduct(baseTour)
    expect(product.startingPrice).toBe(950)
  })

  it("maps lqip field", () => {
    const product = sanityTourToProduct(baseTour)
    expect(product.lqip).toBe("data:image/png;base64,xyz")
  })

  it("handles null optional fields", () => {
    const tour = {
      ...baseTour,
      description: null,
      rating: null,
      reviewCount: null,
      regions: null,
      mainImage: null,
      lqip: null,
    } as unknown as SanityTour
    const product = sanityTourToProduct(tour)
    expect(product.description).toBeNull()
    expect(product.rating).toBeNull()
    expect(product.image).toBeNull()
    expect(product.regions).toBeNull()
    expect(product.lqip).toBeNull()
  })
})
