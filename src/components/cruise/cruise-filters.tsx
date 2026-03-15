"use client"

import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { useCallback, useMemo } from "react"
import { SlidersHorizontal, ArrowUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useTranslations } from "next-intl"

export type SortOption = "price-asc" | "price-desc" | "rating" | "name"
export type DurationFilter = "all" | "day" | "overnight" | "multi"
export type RatingFilter = "all" | "4plus" | "4.5plus"

interface CruiseFiltersProps {
  totalCount: number
  filteredCount: number
}

function parseDuration(filter: DurationFilter, duration: string): boolean {
  if (filter === "all") return true
  const lower = duration.toLowerCase()
  if (filter === "day") return lower.includes("1 day") || lower.includes("day trip")
  if (filter === "overnight") return lower.includes("2 day") || lower.includes("1 night")
  if (filter === "multi") return lower.includes("3 day") || lower.includes("2 night")
  return true
}

export function useFilteredCruises<
  T extends { price: number; rating: number; name: string; duration: string }
>(cruises: T[]) {
  const searchParams = useSearchParams()
  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const duration = (searchParams.get("duration") as DurationFilter) ?? "all"
  const rating = (searchParams.get("rating") as RatingFilter) ?? "all"

  return useMemo(() => {
    let filtered = cruises.filter((c) => {
      if (!parseDuration(duration, c.duration)) return false
      if (rating === "4plus" && c.rating < 4) return false
      if (rating === "4.5plus" && c.rating < 4.5) return false
      return true
    })

    filtered = [...filtered].sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price
      if (sort === "price-desc") return b.price - a.price
      if (sort === "rating") return b.rating - a.rating
      if (sort === "name") return a.name.localeCompare(b.name)
      return 0
    })

    return { filtered, activeFilters: { sort, duration, rating } }
  }, [cruises, sort, duration, rating])
}

export function CruiseFilters({
  totalCount,
  filteredCount,
}: CruiseFiltersProps) {
  const t = useTranslations("cruises")
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const duration = (searchParams.get("duration") as DurationFilter) ?? "all"
  const rating = (searchParams.get("rating") as RatingFilter) ?? "all"

  const activeCount =
    (duration !== "all" ? 1 : 0) + (rating !== "all" ? 1 : 0)

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === "all" || value === "rating") {
        params.delete(key)
      } else {
        params.set(key, value)
      }
      const query = params.toString()
      router.replace(`${pathname}${query ? `?${query}` : ""}`, {
        scroll: false,
      })
    },
    [searchParams, router, pathname]
  )

  const clearFilters = useCallback(() => {
    router.replace(pathname, { scroll: false })
  }, [router, pathname])

  const filterControls = (
    <div className="space-y-4">
      <div>
        <label className="mb-2 block text-sm font-medium">Duration</label>
        <Select
          value={duration}
          onValueChange={(v) => setParam("duration", v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">All durations</SelectItem>
            <SelectItem value="day">Day trip</SelectItem>
            <SelectItem value="overnight">Overnight (2D/1N)</SelectItem>
            <SelectItem value="multi">Multi-day (3D/2N)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium">Rating</label>
        <Select value={rating} onValueChange={(v) => setParam("rating", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">All ratings</SelectItem>
            <SelectItem value="4plus">4+ stars</SelectItem>
            <SelectItem value="4.5plus">4.5+ stars</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )

  return (
    <div className="mb-8 mt-8 px-4 py-5 sm:px-6 sm:py-6">
      {/* Mobile: Sheet trigger + sort */}
      <div className="flex items-center gap-3 md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="h-11 flex-1">
              <SlidersHorizontal className="mr-2 size-4" />
              Filters
              {activeCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-auto rounded-t-xl">
            <SheetHeader>
              <SheetTitle>Filter Cruises</SheetTitle>
            </SheetHeader>
            <div className="py-4">{filterControls}</div>
          </SheetContent>
        </Sheet>

        <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
          <SelectTrigger className="h-11 flex-1">
            <ArrowUpDown className="mr-2 size-4" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="rating">Top rated</SelectItem>
            <SelectItem value="price-asc">Price: low to high</SelectItem>
            <SelectItem value="price-desc">Price: high to low</SelectItem>
            <SelectItem value="name">Name: A to Z</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Desktop: Full-width filter bar */}
      <div className="hidden md:flex md:items-center md:gap-4">
        <div className="flex items-center gap-2 text-sm font-medium text-neutral-700">
          <SlidersHorizontal className="size-4" />
          <span>{t("filterLabel")}</span>
        </div>

        <Select
          value={duration}
          onValueChange={(v) => setParam("duration", v)}
        >
          <SelectTrigger className="h-11 w-[200px]">
            <SelectValue placeholder="Duration" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">All durations</SelectItem>
            <SelectItem value="day">Day trip</SelectItem>
            <SelectItem value="overnight">Overnight (2D/1N)</SelectItem>
            <SelectItem value="multi">Multi-day (3D/2N)</SelectItem>
          </SelectContent>
        </Select>

        <Select value={rating} onValueChange={(v) => setParam("rating", v)}>
          <SelectTrigger className="h-11 w-[180px]">
            <SelectValue placeholder="Rating" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">All ratings</SelectItem>
            <SelectItem value="4plus">4+ stars</SelectItem>
            <SelectItem value="4.5plus">4.5+ stars</SelectItem>
          </SelectContent>
        </Select>

        <div className="mx-2 h-6 w-px bg-neutral-200" />

        <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
          <SelectTrigger className="h-11 w-[200px]">
            <ArrowUpDown className="mr-2 size-4" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="rating">Top rated</SelectItem>
            <SelectItem value="price-asc">Price: low to high</SelectItem>
            <SelectItem value="price-desc">Price: high to low</SelectItem>
            <SelectItem value="name">Name: A to Z</SelectItem>
          </SelectContent>
        </Select>

        {/* Active filter count + clear */}
        {activeCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-muted-foreground"
          >
            Clear filters
          </Button>
        )}

        {/* Results count */}
        <span className="ml-auto text-sm text-muted-foreground">
          {filteredCount === totalCount
            ? `${totalCount} cruises`
            : `${filteredCount} of ${totalCount} cruises`}
        </span>
      </div>

      {/* Mobile results count */}
      <p className="mt-3 text-center text-sm text-muted-foreground md:hidden">
        {filteredCount === totalCount
          ? `${totalCount} cruises`
          : `${filteredCount} of ${totalCount} cruises`}
      </p>
    </div>
  )
}
