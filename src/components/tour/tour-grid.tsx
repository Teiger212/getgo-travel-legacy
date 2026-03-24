"use client"

import { ArrowUpDown, Loader2, SlidersHorizontal } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { VisuallyHidden } from "radix-ui"
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react"
import { fetchTours } from "@/app/[locale]/(site)/tours/actions"
import { EmptyState } from "@/components/shared/empty-state"
import { FilterSidebar, type FilterSection } from "@/components/shared/filter-sidebar"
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
type PriceFilter = "all" | "under100" | "100to300" | "300plus"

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
  const priceFilter = (searchParams.get("price") as PriceFilter) ?? "all"
  const bestForParam = searchParams.get("bestFor") ?? ""
  const selectedBestFor = useMemo(
    () => (bestForParam ? bestForParam.split(",").filter(Boolean) : []),
    [bestForParam],
  )

  return useMemo(() => {
    let filtered = tours.filter((t) => {
      if (duration === "day" && t.durationDays > 1) return false
      if (duration === "short" && (t.durationDays < 2 || t.durationDays > 7)) return false
      if (duration === "medium" && (t.durationDays < 8 || t.durationDays > 14)) return false
      if (duration === "long" && t.durationDays < 15) return false

      if (priceFilter === "under100" && t.price >= 100) return false
      if (priceFilter === "100to300" && (t.price < 100 || t.price > 300)) return false
      if (priceFilter === "300plus" && t.price <= 300) return false

      if (
        selectedBestFor.length > 0 &&
        (!t.bestFor || !selectedBestFor.some((tag) => t.bestFor?.includes(tag)))
      )
        return false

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

    return { filtered, activeFilters: { sort, duration, priceFilter, selectedBestFor } }
  }, [tours, sort, duration, priceFilter, selectedBestFor])
}

function TourFilters({
  totalCount,
  filteredCount,
}: {
  totalCount: number
  filteredCount: number
}) {
  const t = useTranslations("tours")
  const tl = useTranslations("listing")
  const tc = useTranslations("common")
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const duration = (searchParams.get("duration") as DurationFilter) ?? "all"
  const region = (searchParams.get("region") as RegionFilter) ?? "all"
  const priceFilter = (searchParams.get("price") as PriceFilter) ?? "all"
  const bestForParam = searchParams.get("bestFor") ?? ""
  const selectedBestFor = useMemo(
    () => (bestForParam ? bestForParam.split(",").filter(Boolean) : []),
    [bestForParam],
  )

  const activeCount =
    (duration !== "all" ? 1 : 0) +
    (region !== "all" ? 1 : 0) +
    (priceFilter !== "all" ? 1 : 0) +
    (selectedBestFor.length > 0 ? 1 : 0)

  const hasActiveFilters = activeCount > 0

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

  const handleBestForChange = useCallback(
    (value: string, checked: boolean) => {
      const params = new URLSearchParams(searchParams.toString())
      const current = params.get("bestFor") ?? ""
      const tags = current ? current.split(",").filter(Boolean) : []
      const updated = checked ? [...tags, value] : tags.filter((tag) => tag !== value)
      if (updated.length === 0) {
        params.delete("bestFor")
      } else {
        params.set("bestFor", updated.join(","))
      }
      const query = params.toString()
      router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false })
    },
    [searchParams, router, pathname],
  )

  const clearFilters = useCallback(() => {
    router.replace(pathname, { scroll: false })
  }, [router, pathname])

  const sections: FilterSection[] = useMemo(
    () => [
      {
        id: "region",
        label: t("regionFilter"),
        options: REGIONS.map((r) => ({ value: r, label: t(`region_${r}`) })),
        activeValues: region !== "all" ? [region] : [],
        onChange: (value, checked) => setParam("region", checked ? value : "all"),
      },
      {
        id: "duration",
        label: t("duration"),
        options: [
          { value: "day", label: t("dayTours") },
          { value: "short", label: t("shortDuration") },
          { value: "medium", label: t("mediumDuration") },
          { value: "long", label: t("longDuration") },
        ],
        activeValues: duration !== "all" ? [duration] : [],
        onChange: (value, checked) => setParam("duration", checked ? value : "all"),
      },
      {
        id: "price",
        label: tl("priceRange"),
        options: [
          { value: "under100", label: tl("priceUnder100") },
          { value: "100to300", label: tl("price100to300") },
          { value: "300plus", label: tl("price300plus") },
        ],
        activeValues: priceFilter !== "all" ? [priceFilter] : [],
        onChange: (value, checked) => setParam("price", checked ? value : "all"),
      },
      {
        id: "bestFor",
        label: tc("bestFor") ?? "Best For",
        options: [
          { value: "couples", label: tc("bestFor_couples") },
          { value: "families", label: tc("bestFor_families") },
          { value: "solo", label: tc("bestFor_solo") },
          { value: "groups", label: tc("bestFor_groups") },
          { value: "adventure", label: tc("bestFor_adventure") },
          { value: "luxury", label: tc("bestFor_luxury") },
          { value: "honeymoon", label: tc("bestFor_honeymoon") },
          { value: "photography", label: tc("bestFor_photography") },
          { value: "culture", label: tc("bestFor_culture") },
          { value: "budget", label: tc("bestFor_budget") },
        ],
        activeValues: selectedBestFor,
        onChange: handleBestForChange,
      },
    ],
    [t, tl, tc, region, duration, priceFilter, selectedBestFor, setParam, handleBestForChange],
  )

  const resultsText =
    filteredCount === totalCount
      ? t("toursCount", { count: totalCount })
      : t("toursFiltered", { filtered: filteredCount, total: totalCount })

  const sortSelect = (
    <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
      <SelectTrigger className="h-11 w-full">
        <ArrowUpDown className="mr-2 size-4 shrink-0" />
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
  )

  return (
    <>
      {/* Desktop sidebar content */}
      <div className="hidden lg:block">
        <div className="mb-4">{sortSelect}</div>
        <FilterSidebar
          sections={sections}
          resultsCount={filteredCount}
          resultsLabel={resultsText}
          clearAllLabel={tl("clearAll")}
          onClearAll={clearFilters}
          hasActiveFilters={hasActiveFilters}
        />
      </div>

      {/* Mobile sticky filter bar */}
      <div className="sticky top-16 z-10 -mx-4 bg-background/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="h-11 flex-1">
                <SlidersHorizontal className="mr-2 size-4" />
                {tl("filters")}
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
              <VisuallyHidden.Root>
                <SheetTitle>{t("filterTours")}</SheetTitle>
              </VisuallyHidden.Root>
              <div className="flex items-center justify-between px-6 py-4">
                <span className="text-lg font-semibold">{t("filterTours")}</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-sm font-medium text-primary active:text-primary/70"
                  >
                    {tl("clearAll")}
                  </button>
                )}
              </div>
              <div className="overflow-y-auto px-6 py-2" style={{ maxHeight: "60vh" }}>
                <FilterSidebar
                  sections={sections}
                  resultsCount={filteredCount}
                  resultsLabel={resultsText}
                  clearAllLabel={tl("clearAll")}
                  onClearAll={clearFilters}
                  hasActiveFilters={false}
                />
              </div>
              <div className="px-6 py-4">
                <SheetClose asChild>
                  <Button className="h-12 w-full text-base font-semibold">{resultsText}</Button>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex-1">{sortSelect}</div>
        </div>
      </div>
    </>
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
    <div className="mt-8 lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
      {/* Desktop sidebar — sticky, scrollable if tall */}
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
        <TourFilters totalCount={total} filteredCount={filtered.length} />
      </aside>

      {/* Main content column: mobile filter bar + product grid */}
      <div>
        {/* Mobile filter trigger bar — only visible below lg breakpoint */}
        <div className="lg:hidden">
          <TourFilters totalCount={total} filteredCount={filtered.length} />
        </div>

        {filtered.length === 0 ? (
          <div className="mt-4 lg:mt-0">
            <EmptyState
              heading={t("noResults")}
              body={tc("emptyStateBody")}
              clearLabel={tc("clearFilters")}
              onClearFilters={() => router.replace(pathname, { scroll: false })}
            />
          </div>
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
      </div>
    </div>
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
