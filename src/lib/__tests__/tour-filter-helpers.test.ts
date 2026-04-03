import { describe, expect, it } from "vitest"
import {
  matchTourBestFor,
  matchTourDuration,
  matchTourPrice,
  matchTourRegion,
  sortTours,
} from "../tour-filter-helpers"

describe("matchTourDuration", () => {
  it("passes all when no filter selected", () => {
    expect(matchTourDuration([], 5)).toBe(true)
  })

  it("matches day trips (≤1 day)", () => {
    expect(matchTourDuration(["day"], 0)).toBe(true)
    expect(matchTourDuration(["day"], 1)).toBe(true)
    expect(matchTourDuration(["day"], 2)).toBe(false)
  })

  it("matches short trips (2-7 days)", () => {
    expect(matchTourDuration(["short"], 1)).toBe(false)
    expect(matchTourDuration(["short"], 2)).toBe(true)
    expect(matchTourDuration(["short"], 7)).toBe(true)
    expect(matchTourDuration(["short"], 8)).toBe(false)
  })

  it("matches medium trips (8-14 days)", () => {
    expect(matchTourDuration(["medium"], 7)).toBe(false)
    expect(matchTourDuration(["medium"], 8)).toBe(true)
    expect(matchTourDuration(["medium"], 14)).toBe(true)
    expect(matchTourDuration(["medium"], 15)).toBe(false)
  })

  it("matches long trips (≥15 days)", () => {
    expect(matchTourDuration(["long"], 14)).toBe(false)
    expect(matchTourDuration(["long"], 15)).toBe(true)
    expect(matchTourDuration(["long"], 30)).toBe(true)
  })

  it("matches with multiple filters (OR logic)", () => {
    expect(matchTourDuration(["day", "long"], 1)).toBe(true)
    expect(matchTourDuration(["day", "long"], 20)).toBe(true)
    expect(matchTourDuration(["day", "long"], 5)).toBe(false)
  })

  it("returns false for unknown filter value", () => {
    expect(matchTourDuration(["unknown"], 5)).toBe(false)
  })
})

describe("matchTourPrice", () => {
  it("passes all when no filter selected", () => {
    expect(matchTourPrice([], 150)).toBe(true)
  })

  it("matches under100", () => {
    expect(matchTourPrice(["under100"], 50)).toBe(true)
    expect(matchTourPrice(["under100"], 99.99)).toBe(true)
    expect(matchTourPrice(["under100"], 100)).toBe(false)
  })

  it("matches 100to300", () => {
    expect(matchTourPrice(["100to300"], 99)).toBe(false)
    expect(matchTourPrice(["100to300"], 100)).toBe(true)
    expect(matchTourPrice(["100to300"], 300)).toBe(true)
    expect(matchTourPrice(["100to300"], 301)).toBe(false)
  })

  it("matches 300plus", () => {
    expect(matchTourPrice(["300plus"], 300)).toBe(false)
    expect(matchTourPrice(["300plus"], 301)).toBe(true)
    expect(matchTourPrice(["300plus"], 1000)).toBe(true)
  })

  it("matches with multiple filters (OR logic)", () => {
    expect(matchTourPrice(["under100", "300plus"], 50)).toBe(true)
    expect(matchTourPrice(["under100", "300plus"], 500)).toBe(true)
    expect(matchTourPrice(["under100", "300plus"], 200)).toBe(false)
  })
})

describe("matchTourBestFor", () => {
  it("passes all when no filter selected", () => {
    expect(matchTourBestFor([], ["couples"])).toBe(true)
  })

  it("passes when no filter and no bestFor", () => {
    expect(matchTourBestFor([], undefined)).toBe(true)
  })

  it("fails when filter selected but tour has no bestFor", () => {
    expect(matchTourBestFor(["couples"], undefined)).toBe(false)
  })

  it("matches single tag", () => {
    expect(matchTourBestFor(["couples"], ["couples", "luxury"])).toBe(true)
  })

  it("fails when tag not present", () => {
    expect(matchTourBestFor(["adventure"], ["couples", "luxury"])).toBe(false)
  })

  it("matches any of multiple selected (OR logic)", () => {
    expect(matchTourBestFor(["adventure", "couples"], ["couples"])).toBe(true)
  })
})

describe("matchTourRegion", () => {
  it("passes all when no filter selected", () => {
    expect(matchTourRegion([], ["halong"])).toBe(true)
  })

  it("passes when no filter and no regions", () => {
    expect(matchTourRegion([], undefined)).toBe(true)
  })

  it("fails when filter selected but tour has no regions", () => {
    expect(matchTourRegion(["halong"], undefined)).toBe(false)
  })

  it("matches single region", () => {
    expect(matchTourRegion(["halong"], ["halong", "hanoi"])).toBe(true)
  })

  it("fails when region not present", () => {
    expect(matchTourRegion(["sapa"], ["halong", "hanoi"])).toBe(false)
  })

  it("matches any of multiple selected (OR logic)", () => {
    expect(matchTourRegion(["sapa", "halong"], ["halong"])).toBe(true)
  })
})

describe("sortTours", () => {
  const tours = [
    { name: "Beta Tour", price: 200, rating: 4.5, durationDays: 3 },
    { name: "Alpha Tour", price: 100, rating: 5.0, durationDays: 7 },
    { name: "Gamma Tour", price: 300, rating: 4.0, durationDays: 1 },
  ]

  it("sorts by price ascending", () => {
    const sorted = sortTours(tours, "price-asc")
    expect(sorted.map((t) => t.price)).toEqual([100, 200, 300])
  })

  it("sorts by price descending", () => {
    const sorted = sortTours(tours, "price-desc")
    expect(sorted.map((t) => t.price)).toEqual([300, 200, 100])
  })

  it("sorts by rating descending", () => {
    const sorted = sortTours(tours, "rating")
    expect(sorted.map((t) => t.rating)).toEqual([5.0, 4.5, 4.0])
  })

  it("sorts by duration ascending", () => {
    const sorted = sortTours(tours, "duration")
    expect(sorted.map((t) => t.durationDays)).toEqual([1, 3, 7])
  })

  it("sorts by name alphabetically", () => {
    const sorted = sortTours(tours, "name")
    expect(sorted.map((t) => t.name)).toEqual(["Alpha Tour", "Beta Tour", "Gamma Tour"])
  })

  it("handles null ratings (treated as 0)", () => {
    const withNull = [
      { name: "A", price: 100, rating: undefined, durationDays: 1 },
      { name: "B", price: 100, rating: 3.0, durationDays: 1 },
    ]
    const sorted = sortTours(withNull, "rating")
    expect(sorted[0].name).toBe("B")
  })

  it("does not mutate original array", () => {
    const original = [...tours]
    sortTours(tours, "price-asc")
    expect(tours).toEqual(original)
  })
})
