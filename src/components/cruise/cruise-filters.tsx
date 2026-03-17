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
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { VisuallyHidden } from "radix-ui"
import { useTranslations } from "next-intl"

export type SortOption = "price-asc" | "price-desc" | "rating" | "name"
export type DurationFilter = "all" | "day" | "overnight" | "multi"
export type RatingFilter = "all" | "4plus" | "4.5plus"
export type LocationFilter = "all" | "halong" | "lanha" | "baitulong"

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

function parseLocation(filter: LocationFilter, location?: string): boolean {
  if (filter === "all") return true
  const lower = (location || "").toLowerCase()
  if (filter === "halong") return lower.includes("ha long") || lower.includes("halong")
  if (filter === "lanha") return lower.includes("lan ha")
  if (filter === "baitulong") return lower.includes("bai tu long")
  return true
}

export function useFilteredCruises<
  T extends { price: number; rating?: number; name: string; duration: string; location?: string }
>(cruises: T[]) {
  const searchParams = useSearchParams()
  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const duration = (searchParams.get("duration") as DurationFilter) ?? "all"
  const rating = (searchParams.get("rating") as RatingFilter) ?? "all"
  const location = (searchParams.get("location") as LocationFilter) ?? "all"

  return useMemo(() => {
    let filtered = cruises.filter((c) => {
      if (!parseDuration(duration, c.duration)) return false
      if (!parseLocation(location, c.location)) return false
      if (rating === "4plus" && (c.rating == null || c.rating < 4)) return false
      if (rating === "4.5plus" && (c.rating == null || c.rating < 4.5)) return false
      return true
    })

    filtered = [...filtered].sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price
      if (sort === "price-desc") return b.price - a.price
      if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0)
      if (sort === "name") return a.name.localeCompare(b.name)
      return 0
    })

    return { filtered, activeFilters: { sort, duration, rating, location } }
  }, [cruises, sort, duration, rating, location])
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
  const location = (searchParams.get("location") as LocationFilter) ?? "all"

  const activeCount =
    (duration !== "all" ? 1 : 0) + (rating !== "all" ? 1 : 0) + (location !== "all" ? 1 : 0)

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
    <div className="grid grid-cols-2" style={{ rowGap: "2rem", columnGap: "1rem" }}>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          {t("location")}
        </label>
        <Select value={location} onValueChange={(v) => setParam("location", v)}>
          <SelectTrigger className="h-12 w-full text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t("allLocations")}</SelectItem>
            <SelectItem value="halong">{t("locationHalong")}</SelectItem>
            <SelectItem value="lanha">{t("locationLanha")}</SelectItem>
            <SelectItem value="baitulong">{t("locationBaitulong")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          {t("duration")}
        </label>
        <Select
          value={duration}
          onValueChange={(v) => setParam("duration", v)}
        >
          <SelectTrigger className="h-12 w-full text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t("allDurations")}</SelectItem>
            <SelectItem value="day">{t("dayTrip")}</SelectItem>
            <SelectItem value="overnight">{t("overnight")}</SelectItem>
            <SelectItem value="multi">{t("multiDay")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          {t("rating")}
        </label>
        <Select value={rating} onValueChange={(v) => setParam("rating", v)}>
          <SelectTrigger className="h-12 w-full text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t("allRatings")}</SelectItem>
            <SelectItem value="4plus">{t("fourPlusStars")}</SelectItem>
            <SelectItem value="4.5plus">{t("fourHalfPlusStars")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          {t("sortBy")}
        </label>
        <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
          <SelectTrigger className="h-12 w-full text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="rating">{t("topRated")}</SelectItem>
            <SelectItem value="price-asc">{t("priceLowHigh")}</SelectItem>
            <SelectItem value="price-desc">{t("priceHighLow")}</SelectItem>
            <SelectItem value="name">{t("nameAZ")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )

  const resultsText =
    filteredCount === totalCount
      ? t("cruisesCount", { count: totalCount })
      : t("cruisesFiltered", { filtered: filteredCount, total: totalCount })

  return (
    <div className="mb-8 mt-8 px-4 py-5 sm:px-6 sm:py-6">
      {/* Mobile: Single sheet for filters + sort */}
      <div className="flex items-center md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="h-11 w-full">
              <SlidersHorizontal className="mr-2 size-4" />
              {t("filtersAndSort")}
              {activeCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="!gap-0 !rounded-t-2xl !p-0" showCloseButton={false}>
            <VisuallyHidden.Root>
              <SheetTitle>{t("filterCruises")}</SheetTitle>
            </VisuallyHidden.Root>
            <div className="flex items-center justify-between px-6 py-4">
              <span className="text-lg font-semibold">{t("filterCruises")}</span>
              {activeCount > 0 && (
                <button
                  onClick={clearFilters}
                  className="text-sm font-medium text-teal-700 active:text-teal-900"
                >
                  {t("clearFilters")}
                </button>
              )}
            </div>
            <div className="px-6 py-6">{filterControls}</div>
            <div className="px-6 py-4">
              <SheetClose asChild>
                <Button className="h-12 w-full bg-teal-700 text-base font-semibold text-white hover:bg-teal-800">
                  {filteredCount === totalCount
                    ? t("cruisesCount", { count: totalCount })
                    : t("cruisesFiltered", { filtered: filteredCount, total: totalCount })}
                </Button>
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: Full-width filter bar */}
      <div className="hidden md:flex md:items-center md:gap-4">
        <div className="flex items-center gap-2 text-sm font-medium text-neutral-700">
          <SlidersHorizontal className="size-4" />
          <span>{t("filterLabel")}</span>
        </div>

        <Select value={location} onValueChange={(v) => setParam("location", v)}>
          <SelectTrigger className="h-11 w-[180px]">
            <SelectValue placeholder={t("location")} />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t("allLocations")}</SelectItem>
            <SelectItem value="halong">{t("locationHalong")}</SelectItem>
            <SelectItem value="lanha">{t("locationLanha")}</SelectItem>
            <SelectItem value="baitulong">{t("locationBaitulong")}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={duration}
          onValueChange={(v) => setParam("duration", v)}
        >
          <SelectTrigger className="h-11 w-[180px]">
            <SelectValue placeholder={t("duration")} />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t("allDurations")}</SelectItem>
            <SelectItem value="day">{t("dayTrip")}</SelectItem>
            <SelectItem value="overnight">{t("overnight")}</SelectItem>
            <SelectItem value="multi">{t("multiDay")}</SelectItem>
          </SelectContent>
        </Select>

        <Select value={rating} onValueChange={(v) => setParam("rating", v)}>
          <SelectTrigger className="h-11 w-[180px]">
            <SelectValue placeholder={t("rating")} />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t("allRatings")}</SelectItem>
            <SelectItem value="4plus">{t("fourPlusStars")}</SelectItem>
            <SelectItem value="4.5plus">{t("fourHalfPlusStars")}</SelectItem>
          </SelectContent>
        </Select>

        <div style={{ marginLeft: "1.5rem" }}>
          <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
            <SelectTrigger className="h-11 w-[200px]">
              <ArrowUpDown className="mr-2 size-4" />
              <SelectValue placeholder={t("sortBy")} />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="rating">{t("topRated")}</SelectItem>
              <SelectItem value="price-asc">{t("priceLowHigh")}</SelectItem>
              <SelectItem value="price-desc">{t("priceHighLow")}</SelectItem>
              <SelectItem value="name">{t("nameAZ")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Active filter count + clear */}
        {activeCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-muted-foreground"
          >
            {t("clearFilters")}
          </Button>
        )}

        {/* Results count */}
        <span className="ml-auto text-sm text-muted-foreground">
          {resultsText}
        </span>
      </div>

      {/* Mobile results count */}
      <p className="mt-3 text-center text-sm text-muted-foreground md:hidden">
        {resultsText}
      </p>
    </div>
  )
}
