"use client"

import { useSearchParams } from "next/navigation"
import { useMemo } from "react"
import {
  matchBestFor,
  matchCruiseArea,
  matchDuration,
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
    durationDays: number
    cruiseArea?: string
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
  // URL param stays `?location=` for backwards compatibility (inbound links,
  // e2e tests). The underlying field on CruiseCardData is `cruiseArea`.
  const selLocation = splitParam("location")
  const selPrice = splitParam("price")
  const selBestFor = splitParam("bestFor")

  return useMemo(() => {
    const filtered = cruises.filter((c) => {
      if (!matchDuration(selDuration, c.durationDays)) return false
      if (!matchCruiseArea(selLocation, c.cruiseArea)) return false
      if (!matchRating(selRating, c.rating)) return false
      if (!matchPrice(selPrice, c.price)) return false
      if (!matchBestFor(selBestFor, c.bestFor)) return false
      return true
    })

    return { filtered: sortCruises(filtered, sort) }
  }, [cruises, sort, selDuration, selRating, selLocation, selPrice, selBestFor])
}
