"use client"

import { useSearchParams } from "next/navigation"
import { useMemo } from "react"

export type SortOption = "price-asc" | "price-desc" | "rating" | "name"

function matchDuration(selected: string[], duration: string): boolean {
  if (selected.length === 0) return true
  const lower = duration.toLowerCase()
  return selected.some((f) => {
    if (f === "day") return lower.includes("1 day") || lower.includes("day trip")
    if (f === "overnight") return lower.includes("2 day") || lower.includes("1 night")
    if (f === "multi") return lower.includes("3 day") || lower.includes("2 night")
    return false
  })
}

function matchLocation(selected: string[], location?: string): boolean {
  if (selected.length === 0) return true
  const lower = (location || "").toLowerCase()
  return selected.some((f) => {
    if (f === "halong") return lower.includes("ha long") || lower.includes("halong")
    if (f === "lanha") return lower.includes("lan ha")
    if (f === "baitulong") return lower.includes("bai tu long")
    return false
  })
}

function matchRating(selected: string[], rating?: number): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "4plus") return rating != null && rating >= 4
    if (f === "4.5plus") return rating != null && rating >= 4.5
    return false
  })
}

function matchPrice(selected: string[], price: number): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "under100") return price < 100
    if (f === "100to300") return price >= 100 && price <= 300
    if (f === "300plus") return price > 300
    return false
  })
}

function matchBestFor(selectedTags: string[], bestFor?: string[]): boolean {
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

  const splitParam = (key: string) => {
    const v = searchParams.get(key) ?? ""
    return v ? v.split(",").filter(Boolean) : []
  }

  const selDuration = splitParam("duration")
  const selRating = splitParam("rating")
  const selLocation = splitParam("location")
  const selPrice = splitParam("price")
  const selBestFor = splitParam("bestFor")

  return useMemo(() => {
    let filtered = cruises.filter((c) => {
      if (!matchDuration(selDuration, c.duration)) return false
      if (!matchLocation(selLocation, c.location)) return false
      if (!matchRating(selRating, c.rating)) return false
      if (!matchPrice(selPrice, c.price)) return false
      if (!matchBestFor(selBestFor, c.bestFor)) return false
      return true
    })

    filtered = [...filtered].sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price
      if (sort === "price-desc") return b.price - a.price
      if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0)
      if (sort === "name") return a.name.localeCompare(b.name)
      return 0
    })

    return { filtered }
  }, [cruises, sort, selDuration, selRating, selLocation, selPrice, selBestFor])
}
