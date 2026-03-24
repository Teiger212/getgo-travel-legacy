"use client"

import { ArrowUpDown, Loader2, SlidersHorizontal } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { VisuallyHidden } from "radix-ui"
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react"
import { fetchTours } from "@/app/[locale]/(site)/tours/actions"
import { EmptyState } from "@/components/shared/empty-state"
import { type FilterSection, FilterSidebar } from "@/components/shared/filter-sidebar"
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
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { usePathname, useRouter } from "@/i18n/navigation"
import { TOURS_PAGE_SIZE } from "@/lib/constants"

export interface TourCardData extends ProductCardData {
  durationDays: number
  destinations: string[]
  region?: string
  highlights?: string[]
}

type SortOption = "price-asc" | "price-desc" | "rating" | "duration" | "name"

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

function matchTourDuration(selected: string[], durationDays: number): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "day") return durationDays <= 1
    if (f === "short") return durationDays >= 2 && durationDays <= 7
    if (f === "medium") return durationDays >= 8 && durationDays <= 14
    if (f === "long") return durationDays >= 15
    return false
  })
}

function matchTourPrice(selected: string[], price: number): boolean {
  if (selected.length === 0) return true
  return selected.some((f) => {
    if (f === "under100") return price < 100
    if (f === "100to300") return price >= 100 && price <= 300
    if (f === "300plus") return price > 300
    return false
  })
}

function useFilteredTours(tours: TourCardData[]) {
  const searchParams = useSearchParams()
  const sort = (searchParams.get("sort") as SortOption) ?? "rating"

  const splitParam = (key: string) => {
    const v = searchParams.get(key) ?? ""
    return v ? v.split(",").filter(Boolean) : []
  }

  const selDuration = splitParam("duration")
  const selPrice = splitParam("price")
  const selBestFor = splitParam("bestFor")

  return useMemo(() => {
    let filtered = tours.filter((t) => {
      if (!matchTourDuration(selDuration, t.durationDays)) return false
      if (!matchTourPrice(selPrice, t.price)) return false
      if (
        selBestFor.length > 0 &&
        (!t.bestFor || !selBestFor.some((tag) => t.bestFor?.includes(tag)))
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

    return { filtered }
  }, [tours, sort, selDuration, selPrice, selBestFor])
}

function TourFilters({ totalCount, filteredCount }: { totalCount: number; filteredCount: number }) {
  const t = useTranslations("tours")
  const tl = useTranslations("listing")
  const tc = useTranslations("common")
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const splitParam = (key: string) => {
    const v = searchParams.get(key) ?? ""
    return v ? v.split(",").filter(Boolean) : []
  }

  const selectedRegion = splitParam("region")
  const selectedDuration = splitParam("duration")
  const selectedPrice = splitParam("price")
  const selectedBestFor = splitParam("bestFor")

  const activeCount =
    (selectedRegion.length > 0 ? 1 : 0) +
    (selectedDuration.length > 0 ? 1 : 0) +
    (selectedPrice.length > 0 ? 1 : 0) +
    (selectedBestFor.length > 0 ? 1 : 0)

  const hasActiveFilters = activeCount > 0

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === "all" || value === "" || (key === "sort" && value === "rating")) {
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

  const handleMultiChange = useCallback(
    (key: string, value: string, checked: boolean) => {
      const params = new URLSearchParams(searchParams.toString())
      const current = params.get(key) ?? ""
      const values = current ? current.split(",").filter(Boolean) : []
      const updated = checked ? [...values, value] : values.filter((v) => v !== value)
      if (updated.length === 0) {
        params.delete(key)
      } else {
        params.set(key, updated.join(","))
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
        activeValues: selectedRegion,
        onChange: (value, checked) => handleMultiChange("region", value, checked),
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
        activeValues: selectedDuration,
        onChange: (value, checked) => handleMultiChange("duration", value, checked),
      },
      {
        id: "price",
        label: tl("priceRange"),
        options: [
          { value: "under100", label: tl("priceUnder100") },
          { value: "100to300", label: tl("price100to300") },
          { value: "300plus", label: tl("price300plus") },
        ],
        activeValues: selectedPrice,
        onChange: (value, checked) => handleMultiChange("price", value, checked),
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
        onChange: (value, checked) => handleMultiChange("bestFor", value, checked),
      },
    ],
    [
      t,
      tl,
      tc,
      selectedRegion,
      selectedDuration,
      selectedPrice,
      selectedBestFor,
      handleMultiChange,
    ],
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
  const regionParam = searchParams.get("region") ?? ""
  const selectedRegions = useMemo(
    () => (regionParam ? regionParam.split(",").filter(Boolean) : []),
    [regionParam],
  )
  // For server-side fetch: use single region when exactly 1 selected, otherwise fetch all
  const serverRegion = selectedRegions.length === 1 ? selectedRegions[0] : undefined

  const [tours, setTours] = useState(initialTours)
  const [total, setTotal] = useState(totalCount)
  const [isPending, startTransition] = useTransition()

  // Reset when region selection changes via URL
  const prevRegionParam = useRef(regionParam)
  useEffect(() => {
    if (regionParam === prevRegionParam.current) return
    prevRegionParam.current = regionParam
    startTransition(async () => {
      const { tours: fresh, totalCount: freshTotal } = await fetchTours(
        0,
        TOURS_PAGE_SIZE - 1,
        locale,
        serverRegion,
      )
      setTours(fresh)
      setTotal(freshTotal)
    })
  }, [regionParam, serverRegion, locale])

  const { filtered: hookFiltered } = useFilteredTours(tours)
  // Client-side region filter for multi-region selections
  const filtered = useMemo(() => {
    if (selectedRegions.length <= 1) return hookFiltered
    return hookFiltered.filter((t) => t.region && selectedRegions.includes(t.region))
  }, [hookFiltered, selectedRegions])
  const hasMore = tours.length < total

  const handleLoadMore = () => {
    startTransition(async () => {
      const { tours: more } = await fetchTours(
        tours.length,
        tours.length + TOURS_PAGE_SIZE - 1,
        locale,
        serverRegion,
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
