"use client"

import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { Suspense, useMemo } from "react"
import { TopPickCard } from "@/components/conversion/TopPickCard"
import { EmptyState } from "@/components/shared/empty-state"
import { FilterBar, type SortOptionConfig } from "@/components/shared/filter-bar"
import type { FilterSection } from "@/components/shared/filter-sidebar"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { ProductGridSkeleton } from "@/components/shared/product-grid-skeleton"
import { StaggerGrid, StaggerGridItem } from "@/components/shared/stagger-grid"
import { useFilterState } from "@/hooks/use-filter-state"
import { usePathname, useRouter } from "@/i18n/navigation"
import { getBestForLabels } from "@/lib/best-for-labels"
import {
  matchTourBestFor,
  matchTourDuration,
  matchTourPrice,
  matchTourRegion,
  sortTours,
  type TourSortOption,
} from "@/lib/tour-filter-helpers"

export interface TourCardData extends ProductCardData {
  durationDays: number
  regions?: string[]
  highlights?: string[]
}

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
  const sort = (searchParams.get("sort") as TourSortOption) ?? "rating"

  const splitParam = (key: string) => {
    const v = searchParams.get(key) ?? ""
    return v ? v.split(",").filter(Boolean) : []
  }

  const selDuration = splitParam("duration")
  const selPrice = splitParam("price")
  const selBestFor = splitParam("bestFor")
  const selRegion = splitParam("region")

  return useMemo(() => {
    const filtered = sortTours(
      tours.filter((t) => {
        if (!matchTourDuration(selDuration, t.durationDays)) return false
        if (!matchTourPrice(selPrice, t.price)) return false
        if (!matchTourBestFor(selBestFor, t.bestFor)) return false
        if (!matchTourRegion(selRegion, t.regions)) return false
        return true
      }),
      sort,
    )

    return { filtered }
  }, [tours, sort, selDuration, selPrice, selBestFor, selRegion])
}

function TourFilters({ totalCount, filteredCount }: { totalCount: number; filteredCount: number }) {
  const t = useTranslations("tours")
  const tl = useTranslations("listing")
  const tc = useTranslations("common")

  const {
    sort,
    getParamValues,
    setParam,
    handleMultiChange,
    clearFilters,
    activeCount,
    hasActiveFilters,
  } = useFilterState({ filterKeys: ["region", "duration", "price", "bestFor"] })

  const sections: FilterSection[] = useMemo(
    () => [
      {
        id: "price",
        label: tl("priceRange"),
        options: [
          { value: "under100", label: tl("priceUnder100") },
          { value: "100to300", label: tl("price100to300") },
          { value: "300plus", label: tl("price300plus") },
        ],
        activeValues: getParamValues("price"),
        onChange: (value, checked) => handleMultiChange("price", value, checked),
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
        activeValues: getParamValues("duration"),
        onChange: (value, checked) => handleMultiChange("duration", value, checked),
      },
      {
        id: "region",
        label: t("regionFilter"),
        options: REGIONS.map((r) => ({ value: r, label: t(`region_${r}`) })),
        activeValues: getParamValues("region"),
        onChange: (value, checked) => handleMultiChange("region", value, checked),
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
        activeValues: getParamValues("bestFor"),
        onChange: (value, checked) => handleMultiChange("bestFor", value, checked),
      },
    ],
    [t, tl, tc, getParamValues, handleMultiChange],
  )

  const sortOptions: SortOptionConfig[] = useMemo(
    () => [
      { value: "rating", label: t("topRated") },
      { value: "price-asc", label: t("priceLowHigh") },
      { value: "price-desc", label: t("priceHighLow") },
      { value: "duration", label: t("sortDuration") },
      { value: "name", label: t("nameAZ") },
    ],
    [t],
  )

  const resultsText =
    filteredCount === totalCount
      ? t("toursCount", { count: totalCount })
      : t("toursFiltered", { filtered: filteredCount, total: totalCount })

  return (
    <FilterBar
      sections={sections}
      sortOptions={sortOptions}
      sort={sort}
      onSortChange={(v) => setParam("sort", v)}
      totalCount={totalCount}
      filteredCount={filteredCount}
      resultsText={resultsText}
      sheetTitle={t("filterTours")}
      filtersLabel={tl("filters")}
      clearAllLabel={tl("clearAll")}
      onClearAll={clearFilters}
      activeCount={activeCount}
      hasActiveFilters={hasActiveFilters}
    />
  )
}

function TourGridInner({ tours }: { tours: TourCardData[] }) {
  const t = useTranslations("tours")
  const tc = useTranslations("common")
  const router = useRouter()
  const pathname = usePathname()

  const bestForLabels = getBestForLabels(tc)

  const { filtered } = useFilteredTours(tours)
  const topPick = filtered.find((t) => t.isTopPick)
  const remainingTours = topPick ? filtered.filter((t) => t.slug !== topPick.slug) : filtered

  return (
    <div className="mt-8 lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
        <TourFilters totalCount={tours.length} filteredCount={filtered.length} />
      </aside>

      <div>
        <div className="lg:hidden">
          <TourFilters totalCount={tours.length} filteredCount={filtered.length} />
        </div>

        {/* Results count — visible in main content area per D-06 */}
        <p className="mb-4 mt-4 text-sm text-muted-foreground lg:mt-0">
          {filtered.length === tours.length
            ? t("toursCount", { count: tours.length })
            : t("toursFiltered", { filtered: filtered.length, total: tours.length })}
        </p>

        {topPick && (
          <TopPickCard
            item={{
              ...topPick,
              locationLabel: topPick.regions?.[0] ? t(`region_${topPick.regions[0]}`) : undefined,
            }}
            href={`/tours/${topPick.slug}`}
            fromLabel={tc("from")}
            perGuestLabel={tc("perGuest")}
          />
        )}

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
            {remainingTours.map((tour) => (
              <StaggerGridItem key={tour.slug}>
                <ProductCard
                  item={{
                    ...tour,
                    locationLabel: tour.regions?.[0] ? t(`region_${tour.regions[0]}`) : undefined,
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
      </div>
    </div>
  )
}

export function TourGrid({ tours }: { tours: TourCardData[] }) {
  return (
    <Suspense fallback={<ProductGridSkeleton />}>
      <TourGridInner tours={tours} />
    </Suspense>
  )
}
