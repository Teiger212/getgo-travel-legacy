"use client"

import { Suspense, useCallback, useMemo } from "react"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { MapPin, SlidersHorizontal, ArrowUpDown } from "lucide-react"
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
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { StaggerGrid, StaggerGridItem } from "@/components/shared/stagger-grid"

export interface TourCardData extends ProductCardData {
  durationDays: number
  destinations: string[]
}

type SortOption = "price-asc" | "price-desc" | "rating" | "duration" | "name"
type DurationFilter = "all" | "short" | "medium" | "long"

function useFilteredTours(tours: TourCardData[]) {
  const searchParams = useSearchParams()
  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const duration = (searchParams.get("duration") as DurationFilter) ?? "all"

  return useMemo(() => {
    let filtered = tours.filter((t) => {
      if (duration === "short" && t.durationDays > 7) return false
      if (duration === "medium" && (t.durationDays < 8 || t.durationDays > 14)) return false
      if (duration === "long" && t.durationDays < 15) return false
      return true
    })

    filtered = [...filtered].sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price
      if (sort === "price-desc") return b.price - a.price
      if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0)
      if (sort === "duration") return a.durationDays - b.durationDays
      if (sort === "name") return a.name.localeCompare(b.name)
      return 0
    })

    return { filtered, activeFilters: { sort, duration } }
  }, [tours, sort, duration])
}

function TourFilters({
  totalCount,
  filteredCount,
}: {
  totalCount: number
  filteredCount: number
}) {
  const t = useTranslations("tours")
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const duration = (searchParams.get("duration") as DurationFilter) ?? "all"

  const activeCount = duration !== "all" ? 1 : 0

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
        <label className="mb-2 block text-sm font-medium">{t("duration")}</label>
        <Select
          value={duration}
          onValueChange={(v) => setParam("duration", v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t("allDurations")}</SelectItem>
            <SelectItem value="short">{t("shortDuration")}</SelectItem>
            <SelectItem value="medium">{t("mediumDuration")}</SelectItem>
            <SelectItem value="long">{t("longDuration")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )

  const resultsText =
    filteredCount === totalCount
      ? t("toursCount", { count: totalCount })
      : t("toursFiltered", { filtered: filteredCount, total: totalCount })

  return (
    <div className="mb-8 mt-8 px-4 py-5 sm:px-6 sm:py-6">
      {/* Mobile: Sheet trigger + sort */}
      <div className="flex items-center gap-3 md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="h-11 flex-1">
              <SlidersHorizontal className="mr-2 size-4" />
              {t("filters")}
              {activeCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-auto rounded-t-xl">
            <SheetHeader>
              <SheetTitle>{t("filterTours")}</SheetTitle>
            </SheetHeader>
            <div className="py-4">{filterControls}</div>
          </SheetContent>
        </Sheet>

        <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
          <SelectTrigger className="h-11 flex-1">
            <ArrowUpDown className="mr-2 size-4" />
            <SelectValue placeholder={t("sortBy")} />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="rating">{t("topRated")}</SelectItem>
            <SelectItem value="price-asc">{t("priceLowHigh")}</SelectItem>
            <SelectItem value="price-desc">{t("priceHighLow")}</SelectItem>
            <SelectItem value="duration">{t("sortDuration")}</SelectItem>
            <SelectItem value="name">{t("nameAZ")}</SelectItem>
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
            <SelectValue placeholder={t("duration")} />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t("allDurations")}</SelectItem>
            <SelectItem value="short">{t("shortDuration")}</SelectItem>
            <SelectItem value="medium">{t("mediumDuration")}</SelectItem>
            <SelectItem value="long">{t("longDuration")}</SelectItem>
          </SelectContent>
        </Select>

        <div className="mx-2 h-6 w-px bg-neutral-200" />

        <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
          <SelectTrigger className="h-11 w-[200px]">
            <ArrowUpDown className="mr-2 size-4" />
            <SelectValue placeholder={t("sortBy")} />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="rating">{t("topRated")}</SelectItem>
            <SelectItem value="price-asc">{t("priceLowHigh")}</SelectItem>
            <SelectItem value="price-desc">{t("priceHighLow")}</SelectItem>
            <SelectItem value="duration">{t("sortDuration")}</SelectItem>
            <SelectItem value="name">{t("nameAZ")}</SelectItem>
          </SelectContent>
        </Select>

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

function TourGridInner({ tours }: { tours: TourCardData[] }) {
  const tt = useTranslations("tours")
  const { filtered } = useFilteredTours(tours)

  return (
    <>
      <TourFilters
        totalCount={tours.length}
        filteredCount={filtered.length}
      />

      {filtered.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-lg text-muted-foreground">
            {tt("noResults")}
          </p>
        </div>
      ) : (
        <StaggerGrid>
          {filtered.map((tour) => (
            <StaggerGridItem key={tour.slug}>
              <ProductCard
                item={tour}
                href="/tours"
                meta={
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5" />
                    {tour.destinations.length} {tt("destinations")}
                  </span>
                }
              />
            </StaggerGridItem>
          ))}
        </StaggerGrid>
      )}
    </>
  )
}

export function TourGrid({ tours }: { tours: TourCardData[] }) {
  return (
    <Suspense fallback={null}>
      <TourGridInner tours={tours} />
    </Suspense>
  )
}
