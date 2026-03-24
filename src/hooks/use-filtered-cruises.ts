"use client"

import { useSearchParams } from "next/navigation"
import { useMemo } from "react"

export type SortOption = "price-asc" | "price-desc" | "rating" | "name"
export type DurationFilter = "all" | "day" | "overnight" | "multi"
export type RatingFilter = "all" | "4plus" | "4.5plus"
export type LocationFilter = "all" | "halong" | "lanha" | "baitulong"
export type PriceFilter = "all" | "under100" | "100to300" | "300plus"
export type BestForFilter = string // comma-separated values

function parseDuration(filter: DurationFilter, duration: string): boolean {
  if (filter === "all") return true
  const lower = duration.toLowerCase()
  if (filter === "day") return lower.includes("1 day") || lower.includes("day trip")
  if (filter === "overnight") return lower.includes("2 day") || lower.includes("1 night")
  if (filter === "multi") return lower.includes("3 day") || lower.includes("2 night")
  return true
}

function parseLocation(filter: LocationFilter, location?: string): boolean {
  if (filter === "all") return true
  const lower = (location || "").toLowerCase()
  if (filter === "halong") return lower.includes("ha long") || lower.includes("halong")
  if (filter === "lanha") return lower.includes("lan ha")
  if (filter === "baitulong") return lower.includes("bai tu long")
  return true
}

function parsePrice(filter: PriceFilter, price: number): boolean {
  if (filter === "all") return true
  if (filter === "under100") return price < 100
  if (filter === "100to300") return price >= 100 && price <= 300
  if (filter === "300plus") return price > 300
  return true
}

function parseBestFor(selectedTags: string[], bestFor?: string[]): boolean {
  if (selectedTags.length === 0) return true
  if (!bestFor || bestFor.length === 0) return false
  return selectedTags.some((tag) => bestFor.includes(tag))
}

export function useFilteredCruises<
  T extends {
    price: number
    rating?: number
    name: string
    duration: string
    location?: string
    bestFor?: string[]
  },
>(cruises: T[]) {
  const searchParams = useSearchParams()
  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const duration = (searchParams.get("duration") as DurationFilter) ?? "all"
  const rating = (searchParams.get("rating") as RatingFilter) ?? "all"
  const location = (searchParams.get("location") as LocationFilter) ?? "all"
  const priceFilter = (searchParams.get("price") as PriceFilter) ?? "all"
  const bestForParam = searchParams.get("bestFor") ?? ""
  const selectedBestFor = bestForParam ? bestForParam.split(",").filter(Boolean) : []

  return useMemo(() => {
    let filtered = cruises.filter((c) => {
      if (!parseDuration(duration, c.duration)) return false
      if (!parseLocation(location, c.location)) return false
      if (rating === "4plus" && (c.rating == null || c.rating < 4)) return false
      if (rating === "4.5plus" && (c.rating == null || c.rating < 4.5)) return false
      if (!parsePrice(priceFilter, c.price)) return false
      if (!parseBestFor(selectedBestFor, c.bestFor)) return false
      return true
    })

    filtered = [...filtered].sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price
      if (sort === "price-desc") return b.price - a.price
      if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0)
      if (sort === "name") return a.name.localeCompare(b.name)
      return 0
    })

    return {
      filtered,
      activeFilters: { sort, duration, rating, location, priceFilter, selectedBestFor },
    }
  }, [cruises, sort, duration, rating, location, priceFilter, selectedBestFor])
}
