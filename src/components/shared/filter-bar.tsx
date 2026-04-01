"use client"

import { ArrowUpDown, SlidersHorizontal } from "lucide-react"
import { VisuallyHidden } from "radix-ui"
import type { FilterSection } from "@/components/shared/filter-sidebar"
import { FilterSidebar } from "@/components/shared/filter-sidebar"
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

export interface SortOptionConfig {
  value: string
  label: string
}

export interface FilterBarProps {
  sections: FilterSection[]
  sortOptions: SortOptionConfig[]
  sort: string
  onSortChange: (value: string) => void
  totalCount: number
  filteredCount: number
  resultsText: string
  sheetTitle: string
  filtersLabel: string
  clearAllLabel: string
  onClearAll: () => void
  activeCount: number
  hasActiveFilters: boolean
}

export function FilterBar({
  sections,
  sortOptions,
  sort,
  onSortChange,
  filteredCount,
  resultsText,
  sheetTitle,
  filtersLabel,
  clearAllLabel,
  onClearAll,
  activeCount,
  hasActiveFilters,
}: FilterBarProps) {
  const sortSelect = (
    <Select value={sort} onValueChange={onSortChange}>
      <SelectTrigger className="min-h-11 w-full">
        <ArrowUpDown className="mr-2 size-4 shrink-0" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {sortOptions.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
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
          clearAllLabel={clearAllLabel}
          onClearAll={onClearAll}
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
                {filtersLabel}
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
                <SheetTitle>{sheetTitle}</SheetTitle>
              </VisuallyHidden.Root>
              <div className="flex items-center justify-between px-6 py-4">
                <span className="text-lg font-semibold">{sheetTitle}</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="text-sm font-medium text-primary active:text-primary/70"
                  >
                    {clearAllLabel}
                  </button>
                )}
              </div>
              <div className="max-h-[60vh] overflow-y-auto px-6 py-2">
                <FilterSidebar
                  sections={sections}
                  resultsCount={filteredCount}
                  resultsLabel={resultsText}
                  clearAllLabel={clearAllLabel}
                  onClearAll={onClearAll}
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
