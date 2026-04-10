import { describe, expect, it } from "vitest"
import {
  matchBestFor,
  matchCruiseArea,
  matchDuration,
  matchPrice,
  matchRating,
  sortCruises,
} from "@/lib/cruise-filter-helpers"

describe("matchDuration()", () => {
  it("passes all when no filter selected", () => {
    expect(matchDuration([], 1)).toBe(true)
    expect(matchDuration([], 2)).toBe(true)
    expect(matchDuration([], 5)).toBe(true)
    expect(matchDuration([], null)).toBe(true)
  })

  it("day trip: passes when durationDays is 1", () => {
    expect(matchDuration(["day"], 1)).toBe(true)
  })

  it("day trip: passes when durationDays is null (treated as day)", () => {
    expect(matchDuration(["day"], null)).toBe(true)
  })

  it("day trip: fails for overnight (2 days)", () => {
    expect(matchDuration(["day"], 2)).toBe(false)
  })

  it("overnight: passes when durationDays is 2", () => {
    expect(matchDuration(["overnight"], 2)).toBe(true)
  })

  it("overnight: fails for day trip (1 day)", () => {
    expect(matchDuration(["overnight"], 1)).toBe(false)
  })

  it("overnight: fails for multi-night (4 days)", () => {
    expect(matchDuration(["overnight"], 4)).toBe(false)
  })

  it("multi: passes when durationDays >= 3", () => {
    expect(matchDuration(["multi"], 3)).toBe(true)
    expect(matchDuration(["multi"], 6)).toBe(true)
  })

  it("multi: fails for day trip and overnight", () => {
    expect(matchDuration(["multi"], 1)).toBe(false)
    expect(matchDuration(["multi"], 2)).toBe(false)
  })

  it("multiple selections: passes if any matches", () => {
    expect(matchDuration(["day", "overnight"], 1)).toBe(true)
    expect(matchDuration(["day", "overnight"], 2)).toBe(true)
    expect(matchDuration(["day", "overnight"], 4)).toBe(false)
  })
})

describe("matchCruiseArea()", () => {
  it("passes all when no filter selected", () => {
    expect(matchCruiseArea([], "Ha Long Bay")).toBe(true)
    expect(matchCruiseArea([], "Mekong Delta")).toBe(true)
    expect(matchCruiseArea([], undefined)).toBe(true)
  })

  it("halong: matches 'ha long' (case-insensitive)", () => {
    expect(matchCruiseArea(["halong"], "Ha Long Bay")).toBe(true)
    expect(matchCruiseArea(["halong"], "ha long")).toBe(true)
  })

  it("halong: matches 'halong' variant", () => {
    expect(matchCruiseArea(["halong"], "Halong Bay")).toBe(true)
  })

  it("halong: fails for unrelated bay", () => {
    expect(matchCruiseArea(["halong"], "Bai Tu Long")).toBe(false)
  })

  it("lanha: matches 'lan ha'", () => {
    expect(matchCruiseArea(["lanha"], "Lan Ha Bay")).toBe(true)
  })

  it("lanha: fails for ha long", () => {
    expect(matchCruiseArea(["lanha"], "Ha Long Bay")).toBe(false)
  })

  it("baitulong: matches 'bai tu long'", () => {
    expect(matchCruiseArea(["baitulong"], "Bai Tu Long Bay")).toBe(true)
    expect(matchCruiseArea(["baitulong"], "bai tu long")).toBe(true)
  })

  it("baitulong: fails for ha long", () => {
    expect(matchCruiseArea(["baitulong"], "Ha Long Bay")).toBe(false)
  })

  it("mekong: matches 'Mekong Delta'", () => {
    expect(matchCruiseArea(["mekong"], "Mekong Delta")).toBe(true)
    expect(matchCruiseArea(["mekong"], "mekong delta")).toBe(true)
  })

  it("mekong: fails for Ha Long Bay", () => {
    expect(matchCruiseArea(["mekong"], "Ha Long Bay")).toBe(false)
  })

  it("returns false for undefined cruiseArea when filter is set", () => {
    expect(matchCruiseArea(["halong"], undefined)).toBe(false)
    expect(matchCruiseArea(["mekong"], undefined)).toBe(false)
  })

  it("multiple cruiseArea filters: passes if any matches", () => {
    expect(matchCruiseArea(["halong", "lanha"], "Lan Ha Bay")).toBe(true)
    expect(matchCruiseArea(["halong", "lanha"], "Ha Long Bay")).toBe(true)
    expect(matchCruiseArea(["halong", "lanha"], "Bai Tu Long Bay")).toBe(false)
    expect(matchCruiseArea(["halong", "mekong"], "Mekong Delta")).toBe(true)
    expect(matchCruiseArea(["halong", "mekong"], "Bai Tu Long Bay")).toBe(false)
  })
})

describe("matchRating()", () => {
  it("passes all when no filter selected", () => {
    expect(matchRating([], 3.5)).toBe(true)
    expect(matchRating([], undefined)).toBe(true)
  })

  it("4plus: passes for rating >= 4.0", () => {
    expect(matchRating(["4plus"], 4.0)).toBe(true)
    expect(matchRating(["4plus"], 4.5)).toBe(true)
    expect(matchRating(["4plus"], 5.0)).toBe(true)
  })

  it("4plus: fails for rating < 4.0", () => {
    expect(matchRating(["4plus"], 3.9)).toBe(false)
    expect(matchRating(["4plus"], 3.0)).toBe(false)
  })

  it("4plus: fails for undefined rating", () => {
    expect(matchRating(["4plus"], undefined)).toBe(false)
  })

  it("4.5plus: passes for rating >= 4.5", () => {
    expect(matchRating(["4.5plus"], 4.5)).toBe(true)
    expect(matchRating(["4.5plus"], 5.0)).toBe(true)
  })

  it("4.5plus: fails for rating exactly 4.4", () => {
    expect(matchRating(["4.5plus"], 4.4)).toBe(false)
  })

  it("4.5plus: fails for rating = 4.0", () => {
    expect(matchRating(["4.5plus"], 4.0)).toBe(false)
  })

  it("4.5plus: fails for undefined rating", () => {
    expect(matchRating(["4.5plus"], undefined)).toBe(false)
  })

  it("multiple rating filters: passes if any matches", () => {
    // 4.0 matches "4plus" but not "4.5plus"
    expect(matchRating(["4plus", "4.5plus"], 4.0)).toBe(true)
  })
})

describe("matchPrice()", () => {
  it("passes all when no filter selected", () => {
    expect(matchPrice([], 50)).toBe(true)
    expect(matchPrice([], 500)).toBe(true)
  })

  it("under100: passes for price < 100", () => {
    expect(matchPrice(["under100"], 99)).toBe(true)
    expect(matchPrice(["under100"], 0)).toBe(true)
  })

  it("under100: fails for price = 100", () => {
    expect(matchPrice(["under100"], 100)).toBe(false)
  })

  it("100to300: passes for price = 100", () => {
    expect(matchPrice(["100to300"], 100)).toBe(true)
  })

  it("100to300: passes for price = 300", () => {
    expect(matchPrice(["100to300"], 300)).toBe(true)
  })

  it("100to300: passes for price = 200", () => {
    expect(matchPrice(["100to300"], 200)).toBe(true)
  })

  it("100to300: fails for price = 99", () => {
    expect(matchPrice(["100to300"], 99)).toBe(false)
  })

  it("100to300: fails for price = 301", () => {
    expect(matchPrice(["100to300"], 301)).toBe(false)
  })

  it("300plus: passes for price > 300", () => {
    expect(matchPrice(["300plus"], 301)).toBe(true)
    expect(matchPrice(["300plus"], 1000)).toBe(true)
  })

  it("300plus: fails for price = 300", () => {
    expect(matchPrice(["300plus"], 300)).toBe(false)
  })

  it("multiple price filters: passes if any matches", () => {
    expect(matchPrice(["under100", "300plus"], 50)).toBe(true)
    expect(matchPrice(["under100", "300plus"], 400)).toBe(true)
    expect(matchPrice(["under100", "300plus"], 150)).toBe(false)
  })
})

describe("matchBestFor()", () => {
  it("passes all when no tags selected", () => {
    expect(matchBestFor([], ["couples"])).toBe(true)
    expect(matchBestFor([], [])).toBe(true)
    expect(matchBestFor([], undefined)).toBe(true)
  })

  it("passes when a selected tag is in bestFor", () => {
    expect(matchBestFor(["couples"], ["couples", "families"])).toBe(true)
  })

  it("fails when no selected tag is in bestFor", () => {
    expect(matchBestFor(["solo"], ["couples", "families"])).toBe(false)
  })

  it("fails when cruise has empty bestFor array", () => {
    expect(matchBestFor(["couples"], [])).toBe(false)
  })

  it("fails when cruise has undefined bestFor", () => {
    expect(matchBestFor(["couples"], undefined)).toBe(false)
  })

  it("passes when any of multiple selected tags matches", () => {
    expect(matchBestFor(["solo", "couples"], ["couples"])).toBe(true)
  })
})

describe("sortCruises()", () => {
  const cruises = [
    { name: "Zephyr", price: 300, rating: 4.2 },
    { name: "Aurora", price: 100, rating: 4.9 },
    { name: "Mist", price: 200, rating: 4.5 },
  ]

  it("sorts by rating descending (default)", () => {
    const sorted = sortCruises(cruises, "rating")
    expect(sorted[0].name).toBe("Aurora") // 4.9
    expect(sorted[1].name).toBe("Mist") // 4.5
    expect(sorted[2].name).toBe("Zephyr") // 4.2
  })

  it("sorts by price ascending", () => {
    const sorted = sortCruises(cruises, "price-asc")
    expect(sorted[0].price).toBe(100)
    expect(sorted[1].price).toBe(200)
    expect(sorted[2].price).toBe(300)
  })

  it("sorts by price descending", () => {
    const sorted = sortCruises(cruises, "price-desc")
    expect(sorted[0].price).toBe(300)
    expect(sorted[1].price).toBe(200)
    expect(sorted[2].price).toBe(100)
  })

  it("sorts by name alphabetically", () => {
    const sorted = sortCruises(cruises, "name")
    expect(sorted[0].name).toBe("Aurora")
    expect(sorted[1].name).toBe("Mist")
    expect(sorted[2].name).toBe("Zephyr")
  })

  it("does not mutate the original array", () => {
    const original = [...cruises]
    sortCruises(cruises, "price-asc")
    expect(cruises[0].name).toBe(original[0].name)
  })

  it("handles undefined rating in rating sort (treats as 0)", () => {
    const withUndefined = [
      { name: "A", price: 100, rating: undefined },
      { name: "B", price: 200, rating: 4.5 },
    ]
    const sorted = sortCruises(withUndefined, "rating")
    expect(sorted[0].name).toBe("B")
    expect(sorted[1].name).toBe("A")
  })
})
