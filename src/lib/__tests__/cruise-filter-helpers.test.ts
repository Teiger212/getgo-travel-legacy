import { describe, expect, it } from "vitest"
import {
  filterAndSortCruises,
  matchBestFor,
  matchCruiseArea,
  matchDuration,
  matchPrice,
  matchRating,
  sortCruises,
} from "../cruise-filter-helpers"

describe("matchDuration", () => {
  it("passes all when no filter selected", () => {
    expect(matchDuration([], 2)).toBe(true)
  })

  it("matches day trips (durationDays === 1)", () => {
    expect(matchDuration(["day"], 1)).toBe(true)
    expect(matchDuration(["day"], 2)).toBe(false)
  })

  it("matches day when durationDays is null (treat as day trip)", () => {
    expect(matchDuration(["day"], null)).toBe(true)
    expect(matchDuration(["day"], undefined)).toBe(true)
  })

  it("matches overnight (durationDays === 2)", () => {
    expect(matchDuration(["overnight"], 2)).toBe(true)
    expect(matchDuration(["overnight"], 1)).toBe(false)
    expect(matchDuration(["overnight"], 3)).toBe(false)
  })

  it("matches multi (durationDays >= 3)", () => {
    expect(matchDuration(["multi"], 3)).toBe(true)
    expect(matchDuration(["multi"], 10)).toBe(true)
    expect(matchDuration(["multi"], 2)).toBe(false)
    expect(matchDuration(["multi"], null)).toBe(false)
  })

  it("matches with multiple filters (OR logic)", () => {
    expect(matchDuration(["day", "multi"], 1)).toBe(true)
    expect(matchDuration(["day", "multi"], 5)).toBe(true)
    expect(matchDuration(["day", "multi"], 2)).toBe(false)
  })

  it("returns false for unknown filter value", () => {
    expect(matchDuration(["unknown"], 2)).toBe(false)
  })
})

describe("matchCruiseArea", () => {
  it("passes all when no filter selected", () => {
    expect(matchCruiseArea([], "Ha Long Bay")).toBe(true)
  })

  it("matches halong", () => {
    expect(matchCruiseArea(["halong"], "Ha Long Bay")).toBe(true)
    expect(matchCruiseArea(["halong"], "Halong Bay")).toBe(true)
    expect(matchCruiseArea(["halong"], "Lan Ha Bay")).toBe(false)
  })

  it("matches lanha", () => {
    expect(matchCruiseArea(["lanha"], "Lan Ha Bay")).toBe(true)
    expect(matchCruiseArea(["lanha"], "Ha Long Bay")).toBe(false)
  })

  it("matches baitulong", () => {
    expect(matchCruiseArea(["baitulong"], "Bai Tu Long Bay")).toBe(true)
    expect(matchCruiseArea(["baitulong"], "Ha Long Bay")).toBe(false)
  })

  it("matches mekong", () => {
    expect(matchCruiseArea(["mekong"], "Mekong Delta")).toBe(true)
    expect(matchCruiseArea(["mekong"], "Ha Long Bay")).toBe(false)
  })

  it("handles undefined cruiseArea", () => {
    expect(matchCruiseArea(["halong"], undefined)).toBe(false)
    expect(matchCruiseArea([], undefined)).toBe(true)
  })

  it("matches case-insensitively", () => {
    expect(matchCruiseArea(["halong"], "ha long bay")).toBe(true)
    expect(matchCruiseArea(["mekong"], "MEKONG DELTA")).toBe(true)
  })

  it("matches with multiple filters (OR logic)", () => {
    expect(matchCruiseArea(["halong", "lanha"], "Lan Ha Bay")).toBe(true)
    expect(matchCruiseArea(["halong", "lanha"], "Mekong Delta")).toBe(false)
  })
})

describe("matchRating", () => {
  it("passes all when no filter selected", () => {
    expect(matchRating([], 3)).toBe(true)
  })

  it("matches 4plus", () => {
    expect(matchRating(["4plus"], 4)).toBe(true)
    expect(matchRating(["4plus"], 4.9)).toBe(true)
    expect(matchRating(["4plus"], 3.9)).toBe(false)
  })

  it("matches 4.5plus", () => {
    expect(matchRating(["4.5plus"], 4.5)).toBe(true)
    expect(matchRating(["4.5plus"], 5)).toBe(true)
    expect(matchRating(["4.5plus"], 4.4)).toBe(false)
  })

  it("fails when rating is undefined", () => {
    expect(matchRating(["4plus"], undefined)).toBe(false)
  })

  it("returns false for unknown filter value", () => {
    expect(matchRating(["unknown"], 4.5)).toBe(false)
  })
})

describe("matchPrice", () => {
  it("passes all when no filter selected", () => {
    expect(matchPrice([], 200)).toBe(true)
  })

  it("matches under100", () => {
    expect(matchPrice(["under100"], 99)).toBe(true)
    expect(matchPrice(["under100"], 99.99)).toBe(true)
    expect(matchPrice(["under100"], 100)).toBe(false)
  })

  it("matches 100to300", () => {
    expect(matchPrice(["100to300"], 100)).toBe(true)
    expect(matchPrice(["100to300"], 300)).toBe(true)
    expect(matchPrice(["100to300"], 99)).toBe(false)
    expect(matchPrice(["100to300"], 301)).toBe(false)
  })

  it("matches 300plus", () => {
    expect(matchPrice(["300plus"], 301)).toBe(true)
    expect(matchPrice(["300plus"], 1000)).toBe(true)
    expect(matchPrice(["300plus"], 300)).toBe(false)
  })

  it("matches with multiple filters (OR logic)", () => {
    expect(matchPrice(["under100", "300plus"], 50)).toBe(true)
    expect(matchPrice(["under100", "300plus"], 500)).toBe(true)
    expect(matchPrice(["under100", "300plus"], 200)).toBe(false)
  })

  it("always passes price-on-request items (price <= 0) regardless of bucket", () => {
    expect(matchPrice(["under100"], 0)).toBe(true)
    expect(matchPrice(["300plus"], 0)).toBe(true)
    expect(matchPrice(["100to300"], 0)).toBe(true)
  })
})

describe("matchBestFor", () => {
  it("passes all when no filter selected", () => {
    expect(matchBestFor([], ["couples"])).toBe(true)
  })

  it("passes when no filter and no bestFor", () => {
    expect(matchBestFor([], undefined)).toBe(true)
  })

  it("fails when filter selected but cruise has no bestFor", () => {
    expect(matchBestFor(["couples"], undefined)).toBe(false)
    expect(matchBestFor(["couples"], [])).toBe(false)
  })

  it("matches single tag", () => {
    expect(matchBestFor(["couples"], ["couples", "luxury"])).toBe(true)
  })

  it("fails when tag not present", () => {
    expect(matchBestFor(["adventure"], ["couples", "luxury"])).toBe(false)
  })

  it("matches any of multiple selected (OR logic)", () => {
    expect(matchBestFor(["adventure", "couples"], ["couples"])).toBe(true)
  })
})

describe("sortCruises", () => {
  const cruises = [
    { name: "Beta Cruise", price: 200, rating: 4.5 },
    { name: "Alpha Cruise", price: 100, rating: 5.0 },
    { name: "Gamma Cruise", price: 300, rating: 4.0 },
  ]

  it("sorts by price ascending", () => {
    const sorted = sortCruises(cruises, "price-asc")
    expect(sorted.map((c) => c.price)).toEqual([100, 200, 300])
  })

  it("sorts by price descending", () => {
    const sorted = sortCruises(cruises, "price-desc")
    expect(sorted.map((c) => c.price)).toEqual([300, 200, 100])
  })

  it("sorts price-on-request items (price <= 0) last in both directions", () => {
    const withRequest = [
      { name: "Request Cruise", price: 0, rating: 4.8 },
      { name: "Beta Cruise", price: 200, rating: 4.5 },
      { name: "Alpha Cruise", price: 100, rating: 5.0 },
    ]
    expect(sortCruises(withRequest, "price-asc").map((c) => c.price)).toEqual([100, 200, 0])
    expect(sortCruises(withRequest, "price-desc").map((c) => c.price)).toEqual([200, 100, 0])
  })

  it("sorts by rating descending", () => {
    const sorted = sortCruises(cruises, "rating")
    expect(sorted.map((c) => c.rating)).toEqual([5.0, 4.5, 4.0])
  })

  it("sorts by name alphabetically", () => {
    const sorted = sortCruises(cruises, "name")
    expect(sorted.map((c) => c.name)).toEqual(["Alpha Cruise", "Beta Cruise", "Gamma Cruise"])
  })

  it("handles undefined rating (treated as 0)", () => {
    const withUndefined = [
      { name: "A", price: 100, rating: undefined },
      { name: "B", price: 100, rating: 3.0 },
    ]
    const sorted = sortCruises(withUndefined, "rating")
    expect(sorted[0].name).toBe("B")
  })

  it("does not mutate original array", () => {
    const original = [...cruises]
    sortCruises(cruises, "price-asc")
    expect(cruises).toEqual(original)
  })
})

describe("filterAndSortCruises", () => {
  const cruises = [
    {
      name: "Ha Long Day Trip",
      price: 80,
      rating: 4.2,
      durationDays: 1,
      cruiseArea: "Ha Long Bay",
      bestFor: ["families"],
    },
    {
      name: "Lan Ha Overnight",
      price: 250,
      rating: 4.8,
      durationDays: 2,
      cruiseArea: "Lan Ha Bay",
      bestFor: ["couples"],
    },
    {
      name: "Ha Long Multi",
      price: 450,
      rating: 4.6,
      durationDays: 3,
      cruiseArea: "Ha Long Bay",
      bestFor: ["luxury"],
    },
  ]

  it("returns all cruises with no filters, sorted by rating desc", () => {
    const { filtered, totalCount, filteredCount, sort } = filterAndSortCruises(cruises, {})
    expect(totalCount).toBe(3)
    expect(filteredCount).toBe(3)
    expect(sort).toBe("rating")
    expect(filtered[0].name).toBe("Lan Ha Overnight")
  })

  it("filters by duration", () => {
    const { filtered } = filterAndSortCruises(cruises, { duration: "day" })
    expect(filtered).toHaveLength(1)
    expect(filtered[0].name).toBe("Ha Long Day Trip")
  })

  it("filters by location", () => {
    const { filtered } = filterAndSortCruises(cruises, { location: "lanha" })
    expect(filtered).toHaveLength(1)
    expect(filtered[0].name).toBe("Lan Ha Overnight")
  })

  it("filters by price", () => {
    const { filtered } = filterAndSortCruises(cruises, { price: "under100" })
    expect(filtered).toHaveLength(1)
    expect(filtered[0].name).toBe("Ha Long Day Trip")
  })

  it("filters by rating", () => {
    const { filtered } = filterAndSortCruises(cruises, { rating: "4.5plus" })
    expect(filtered).toHaveLength(2)
  })

  it("filters by bestFor", () => {
    const { filtered } = filterAndSortCruises(cruises, { bestFor: "couples" })
    expect(filtered).toHaveLength(1)
    expect(filtered[0].name).toBe("Lan Ha Overnight")
  })

  it("applies multiple filters (AND logic across dimensions)", () => {
    const { filtered } = filterAndSortCruises(cruises, { location: "halong", price: "300plus" })
    expect(filtered).toHaveLength(1)
    expect(filtered[0].name).toBe("Ha Long Multi")
  })

  it("respects sort param", () => {
    const { filtered, sort } = filterAndSortCruises(cruises, { sort: "price-asc" })
    expect(sort).toBe("price-asc")
    expect(filtered.map((c) => c.price)).toEqual([80, 250, 450])
  })

  it("returns empty when no cruises match", () => {
    const { filtered, filteredCount } = filterAndSortCruises(cruises, {
      price: "under100",
      rating: "4.5plus",
    })
    expect(filtered).toHaveLength(0)
    expect(filteredCount).toBe(0)
  })
})
