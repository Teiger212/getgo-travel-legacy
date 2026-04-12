"use client"

import { useLocale, useTranslations } from "next-intl"
import { useCallback, useMemo } from "react"
import { FilterBar, type SortOptionConfig } from "@/components/shared/filter-bar"
import type { FilterSection } from "@/components/shared/filter-sidebar"
import { useFilterState } from "@/hooks/use-filter-state"
import { usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackFilterApplied } from "@/lib/analytics/events"
import { TOUR_FILTER_KEYS } from "@/lib/tour-filter-helpers"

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

export function TourFilters({
  totalCount,
  filteredCount,
}: {
  totalCount: number
  filteredCount: number
}) {
  const t = useTranslations("tours")
  const tl = useTranslations("listing")
  const tc = useTranslations("common")
  const locale = useLocale()
  const pathname = usePathname()

  const {
    sort,
    getParamValues,
    setParam,
    handleMultiChange,
    clearFilters,
    activeCount,
    hasActiveFilters,
  } = useFilterState({ filterKeys: [...TOUR_FILTER_KEYS] })

  const trackedHandleMultiChange = useCallback(
    (key: string, value: string, checked: boolean) => {
      trackFilterApplied({
        attribution: readAttributionState(),
        action: checked ? "add" : "remove",
        filterKey: key,
        filterValue: value,
        locale,
        page: "tours",
        pagePath: pathname,
      })
      handleMultiChange(key, value, checked)
    },
    [handleMultiChange, locale, pathname],
  )

  const trackedSetSort = useCallback(
    (v: string) => {
      trackFilterApplied({
        attribution: readAttributionState(),
        action: "set",
        filterKey: "sort",
        filterValue: v,
        locale,
        page: "tours",
        pagePath: pathname,
      })
      setParam("sort", v)
    },
    [setParam, locale, pathname],
  )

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
        onChange: (value, checked) => trackedHandleMultiChange("price", value, checked),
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
        onChange: (value, checked) => trackedHandleMultiChange("duration", value, checked),
      },
      {
        id: "region",
        label: t("regionFilter"),
        options: REGIONS.map((r) => ({ value: r, label: t(`region_${r}`) })),
        activeValues: getParamValues("region"),
        onChange: (value, checked) => trackedHandleMultiChange("region", value, checked),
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
        onChange: (value, checked) => trackedHandleMultiChange("bestFor", value, checked),
      },
    ],
    [t, tl, tc, getParamValues, trackedHandleMultiChange],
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
      onSortChange={trackedSetSort}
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
