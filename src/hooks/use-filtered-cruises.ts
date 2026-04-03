"use client"

import { useSearchParams } from "next/navigation"
import { useMemo } from "react"
import {
  matchBestFor,
  matchDuration,
  matchLocation,
  matchPrice,
  matchRating,
  sortCruises,
} from "@/lib/cruise-filter-helpers"

export type { SortOption } from "@/lib/cruise-filter-helpers"

export function useFilteredCruises<
  T extends {
    price: number
    rating?: number
    name: string
    duration: string
    durationNights?: number | null
    location?: string
    bestFor?: string[]
  },
>(cruises: T[]) {
  const searchParams = useSearchParams()
  const sort =
    (searchParams.get("sort") as "price-asc" | "price-desc" | "rating" | "name") ?? "rating"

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
    const filtered = cruises.filter((c) => {
      if (!matchDuration(selDuration, c.durationNights)) return false
      if (!matchLocation(selLocation, c.location)) return false
      if (!matchRating(selRating, c.rating)) return false
      if (!matchPrice(selPrice, c.price)) return false
      if (!matchBestFor(selBestFor, c.bestFor)) return false
      return true
    })

    return { filtered: sortCruises(filtered, sort) }
  }, [cruises, sort, selDuration, selRating, selLocation, selPrice, selBestFor])
}
