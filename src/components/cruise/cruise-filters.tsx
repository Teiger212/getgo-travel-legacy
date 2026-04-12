"use client"

import { useLocale, useTranslations } from "next-intl"
import { useCallback, useMemo } from "react"
import { FilterBar, type SortOptionConfig } from "@/components/shared/filter-bar"
import type { FilterSection } from "@/components/shared/filter-sidebar"
import { useFilterState } from "@/hooks/use-filter-state"
import { usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackFilterApplied } from "@/lib/analytics/events"
import { CRUISE_FILTER_KEYS } from "@/lib/cruise-filter-helpers"

interface CruiseFiltersProps {
  totalCount: number
  filteredCount: number
}

export function CruiseFilters({ totalCount, filteredCount }: CruiseFiltersProps) {
  const t = useTranslations("cruises")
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
  } = useFilterState({ filterKeys: [...CRUISE_FILTER_KEYS] })

  const trackedHandleMultiChange = useCallback(
    (key: string, value: string, checked: boolean) => {
      trackFilterApplied({
        attribution: readAttributionState(),
        action: checked ? "add" : "remove",
        filterKey: key,
        filterValue: value,
        locale,
        page: "cruises",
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
        page: "cruises",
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
          { value: "day", label: t("dayTrip") },
          { value: "overnight", label: t("overnight") },
          { value: "multi", label: t("multiDay") },
        ],
        activeValues: getParamValues("duration"),
        onChange: (value, checked) => trackedHandleMultiChange("duration", value, checked),
      },
      {
        id: "location",
        label: t("location"),
        options: [
          { value: "halong", label: t("locationHalong") },
          { value: "lanha", label: t("locationLanha") },
          { value: "baitulong", label: t("locationBaitulong") },
          { value: "mekong", label: t("locationMekong") },
        ],
        activeValues: getParamValues("location"),
        onChange: (value, checked) => trackedHandleMultiChange("location", value, checked),
      },
      {
        id: "rating",
        label: t("rating"),
        options: [
          { value: "4plus", label: t("fourPlusStars") },
          { value: "4.5plus", label: t("fourHalfPlusStars") },
        ],
        activeValues: getParamValues("rating"),
        onChange: (value, checked) => trackedHandleMultiChange("rating", value, checked),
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
      { value: "name", label: t("nameAZ") },
    ],
    [t],
  )

  const resultsText =
    filteredCount === totalCount
      ? t("cruisesCount", { count: totalCount })
      : t("cruisesFiltered", { filtered: filteredCount, total: totalCount })

  return (
    <FilterBar
      sections={sections}
      sortOptions={sortOptions}
      sort={sort}
      onSortChange={trackedSetSort}
      totalCount={totalCount}
      filteredCount={filteredCount}
      resultsText={resultsText}
      sheetTitle={t("filterCruises")}
      filtersLabel={tl("filters")}
      clearAllLabel={tl("clearAll")}
      onClearAll={clearFilters}
      activeCount={activeCount}
      hasActiveFilters={hasActiveFilters}
    />
  )
}
