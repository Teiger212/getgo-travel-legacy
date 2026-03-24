"use client"

import { ArrowUpDown, Loader2, SlidersHorizontal } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react"
import { fetchTours } from "@/app/[locale]/(site)/tours/actions"
import { EmptyState } from "@/components/shared/empty-state"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { ProductGridSkeleton } from "@/components/shared/product-grid-skeleton"
import { StaggerGrid, StaggerGridItem } from "@/components/shared/stagger-grid"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { usePathname, useRouter } from "@/i18n/navigation"
import { TOURS_PAGE_SIZE } from "@/lib/constants"

export interface TourCardData extends ProductCardData {
  durationDays: number
  destinations: string[]
  region?: string
  highlights?: string[]
}

type SortOption = "price-asc" | "price-desc" | "rating" | "duration" | "name"
type DurationFilter = "all" | "day" | "short" | "medium" | "long"
type RegionFilter = string

const REGIONS = [
  "halong",
  "hanoi",
  "sapa",
  "northeast",
  "ninhbinh",
  "hue",
  "hoian",
  "centralHighlands",
  "southCoast",
  "hochiminh",
  "mekong",
] as const

function useFilteredTours(tours: TourCardData[]) {
  const searchParams = useSearchParams()
  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const duration = (searchParams.get("duration") as DurationFilter) ?? "all"

  return useMemo(() => {
    let filtered = tours.filter((t) => {
      if (duration === "day" && t.durationDays > 1) return false
      if (duration === "short" && (t.durationDays < 2 || t.durationDays > 7)) return false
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

function TourFilters({ totalCount, filteredCount }: { totalCount: number; filteredCount: number }) {
  const t = useTranslations("tours")
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const duration = (searchParams.get("duration") as DurationFilter) ?? "all"
  const region = (searchParams.get("region") as RegionFilter) ?? "all"

  const activeCount = (duration !== "all" ? 1 : 0) + (region !== "all" ? 1 : 0)

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === "all" || (key === "sort" && value === "rating")) {
        params.delete(key)
      } else {
        params.set(key, value)
      }
      const query = params.toString()
      router.replace(`${pathname}${query ? `?${query}` : ""}`, {
        scroll: false,
      })
    },
    [searchParams, router, pathname],
  )

  const clearFilters = useCallback(() => {
    router.replace(pathname, { scroll: false })
  }, [router, pathname])

  const regionSelect = (
    <Select value={region} onValueChange={(v) => setParam("region", v)}>
      <SelectTrigger className="h-11 w-full md:w-[200px]">
        <SelectValue placeholder={t("regionFilter")} />
      </SelectTrigger>
      <SelectContent position="popper">
        <SelectItem value="all">{t("allRegions")}</SelectItem>
        {REGIONS.map((r) => (
          <SelectItem key={r} value={r}>
            {t(`region_${r}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  const durationSelect = (
    <Select value={duration} onValueChange={(v) => setParam("duration", v)}>
      <SelectTrigger className="h-11 w-full md:w-[200px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        <SelectItem value="all">{t("allDurations")}</SelectItem>
        <SelectItem value="day">{t("dayTours")}</SelectItem>
        <SelectItem value="short">{t("shortDuration")}</SelectItem>
        <SelectItem value="medium">{t("mediumDuration")}</SelectItem>
        <SelectItem value="long">{t("longDuration")}</SelectItem>
      </SelectContent>
    </Select>
  )

  const filterControls = (
    <div className="space-y-4">
      <div>
        <label className="mb-2 block text-sm font-medium">{t("regionFilter")}</label>
        {regionSelect}
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium">{t("duration")}</label>
        {durationSelect}
      </div>
    </div>
  )

  const resultsText =
    filteredCount === totalCount
      ? t("toursCount", { count: totalCount })
      : t("toursFiltered", { filtered: filteredCount, total: totalCount })

  return (
    <div className="mb-8 mt-8 py-5 sm:py-6">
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
          <SheetContent
            side="bottom"
            className="!gap-0 !rounded-t-2xl !p-0"
            showCloseButton={false}
          >
            <SheetHeader className="px-6 py-4">
              <SheetTitle>{t("filterTours")}</SheetTitle>
            </SheetHeader>
            <div className="px-6 py-4">{filterControls}</div>
            <div className="px-6 pb-8 pt-4">
              <SheetClose asChild>
                <Button size="lg" className="w-full">
                  {filteredCount === totalCount
                    ? t("toursCount", { count: totalCount })
                    : t("toursFiltered", { filtered: filteredCount, total: totalCount })}
                </Button>
              </SheetClose>
            </div>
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

        {regionSelect}

        {durationSelect}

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

        <span className="ml-auto text-sm text-muted-foreground">{resultsText}</span>
      </div>

      {/* Mobile results count */}
      <p className="mt-3 text-center text-sm text-muted-foreground md:hidden">{resultsText}</p>
    </div>
  )
}

function TourGridInner({
  initialTours,
  totalCount,
  locale,
}: {
  initialTours: TourCardData[]
  totalCount: number
  locale: string
}) {
  const t = useTranslations("tours")
  const tc = useTranslations("common")

  const bestForLabels: Record<string, string> = {
    couples: tc("bestFor_couples"),
    families: tc("bestFor_families"),
    solo: tc("bestFor_solo"),
    groups: tc("bestFor_groups"),
    adventure: tc("bestFor_adventure"),
    luxury: tc("bestFor_luxury"),
    honeymoon: tc("bestFor_honeymoon"),
    photography: tc("bestFor_photography"),
    culture: tc("bestFor_culture"),
    budget: tc("bestFor_budget"),
  }
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const region = searchParams.get("region") ?? undefined

  const [tours, setTours] = useState(initialTours)
  const [total, setTotal] = useState(totalCount)
  const [isPending, startTransition] = useTransition()

  // Reset when region changes via URL
  const prevRegion = useRef(region)
  useEffect(() => {
    if (region === prevRegion.current) return
    prevRegion.current = region
    startTransition(async () => {
      const { tours: fresh, totalCount: freshTotal } = await fetchTours(
        0,
        TOURS_PAGE_SIZE - 1,
        locale,
        region,
      )
      setTours(fresh)
      setTotal(freshTotal)
    })
  }, [region, locale])

  const { filtered } = useFilteredTours(tours)
  const hasMore = tours.length < total

  const handleLoadMore = () => {
    startTransition(async () => {
      const { tours: more } = await fetchTours(
        tours.length,
        tours.length + TOURS_PAGE_SIZE - 1,
        locale,
        region,
      )
      setTours((prev) => [...prev, ...more])
    })
  }

  return (
    <>
      <TourFilters totalCount={total} filteredCount={filtered.length} />

      {filtered.length === 0 ? (
        <EmptyState
          heading={t("noResults")}
          body={tc("emptyStateBody")}
          clearLabel={tc("clearFilters")}
          onClearFilters={() => router.replace(pathname, { scroll: false })}
        />
      ) : (
        <StaggerGrid>
          {filtered.map((tour) => (
            <StaggerGridItem key={tour.slug}>
              <ProductCard
                item={{
                  ...tour,
                  locationLabel: tour.region ? t(`region_${tour.region}`) : undefined,
                }}
                href="/tours"
                fromLabel={tc("from")}
                perGuestLabel={tc("perGuest")}
                bestForLabels={bestForLabels}
              />
            </StaggerGridItem>
          ))}
        </StaggerGrid>
      )}

      {/* Load More */}
      {hasMore && (
        <div className="mt-10 flex flex-col items-center gap-3">
          <Button
            variant="outline"
            size="lg"
            onClick={handleLoadMore}
            disabled={isPending}
            className="min-w-[200px]"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                {t("loadingMore")}
              </>
            ) : (
              t("loadMore")
            )}
          </Button>
          <p className="text-sm text-muted-foreground">
            {t("showingOf", { loaded: tours.length, total })}
          </p>
        </div>
      )}
    </>
  )
}

export function TourGrid({
  initialTours,
  totalCount,
  locale,
}: {
  initialTours: TourCardData[]
  totalCount: number
  locale: string
}) {
  return (
    <Suspense fallback={<ProductGridSkeleton />}>
      <TourGridInner initialTours={initialTours} totalCount={totalCount} locale={locale} />
    </Suspense>
  )
}
