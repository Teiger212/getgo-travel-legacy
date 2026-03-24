"use client"

import { ArrowUpDown, SlidersHorizontal } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { VisuallyHidden } from "radix-ui"
import { useCallback, useMemo } from "react"
import { type FilterSection, FilterSidebar } from "@/components/shared/filter-sidebar"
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
import type { SortOption } from "@/hooks/use-filtered-cruises"
import { usePathname, useRouter } from "@/i18n/navigation"

interface CruiseFiltersProps {
  totalCount: number
  filteredCount: number
}

export function CruiseFilters({ totalCount, filteredCount }: CruiseFiltersProps) {
  const t = useTranslations("cruises")
  const tl = useTranslations("listing")
  const tc = useTranslations("common")
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const sort = (searchParams.get("sort") as SortOption) ?? "rating"
  const selectedDuration = useMemo(
    () => (searchParams.get("duration") ?? "").split(",").filter(Boolean),
    [searchParams],
  )
  const selectedRating = useMemo(
    () => (searchParams.get("rating") ?? "").split(",").filter(Boolean),
    [searchParams],
  )
  const selectedLocation = useMemo(
    () => (searchParams.get("location") ?? "").split(",").filter(Boolean),
    [searchParams],
  )
  const selectedPrice = useMemo(
    () => (searchParams.get("price") ?? "").split(",").filter(Boolean),
    [searchParams],
  )
  const selectedBestFor = useMemo(
    () => (searchParams.get("bestFor") ?? "").split(",").filter(Boolean),
    [searchParams],
  )

  const activeCount =
    (selectedDuration.length > 0 ? 1 : 0) +
    (selectedRating.length > 0 ? 1 : 0) +
    (selectedLocation.length > 0 ? 1 : 0) +
    (selectedPrice.length > 0 ? 1 : 0) +
    (selectedBestFor.length > 0 ? 1 : 0)

  const hasActiveFilters = activeCount > 0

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
        id: "duration",
        label: t("duration"),
        options: [
          { value: "day", label: t("dayTrip") },
          { value: "overnight", label: t("overnight") },
          { value: "multi", label: t("multiDay") },
        ],
        activeValues: selectedDuration,
        onChange: (value, checked) => handleMultiChange("duration", value, checked),
      },
      {
        id: "location",
        label: t("location"),
        options: [
          { value: "halong", label: t("locationHalong") },
          { value: "lanha", label: t("locationLanha") },
          { value: "baitulong", label: t("locationBaitulong") },
        ],
        activeValues: selectedLocation,
        onChange: (value, checked) => handleMultiChange("location", value, checked),
      },
      {
        id: "rating",
        label: t("rating"),
        options: [
          { value: "4plus", label: t("fourPlusStars") },
          { value: "4.5plus", label: t("fourHalfPlusStars") },
        ],
        activeValues: selectedRating,
        onChange: (value, checked) => handleMultiChange("rating", value, checked),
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
      selectedDuration,
      selectedLocation,
      selectedRating,
      selectedPrice,
      selectedBestFor,
      handleMultiChange,
    ],
  )

  const resultsText =
    filteredCount === totalCount
      ? t("cruisesCount", { count: totalCount })
      : t("cruisesFiltered", { filtered: filteredCount, total: totalCount })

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
                <SheetTitle>{t("filterCruises")}</SheetTitle>
              </VisuallyHidden.Root>
              <div className="flex items-center justify-between px-6 py-4">
                <span className="text-lg font-semibold">{t("filterCruises")}</span>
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
