"use client"

import { MapPin, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import { Suspense, useCallback } from "react"
import { EmptyState } from "@/components/shared/empty-state"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { ProductGridSkeleton } from "@/components/shared/product-grid-skeleton"
import { StaggerGrid, StaggerGridItem } from "@/components/shared/stagger-grid"
import { useFilteredCruises } from "@/hooks/use-filtered-cruises"
import { usePathname, useRouter } from "@/i18n/navigation"
import { getBestForLabels } from "@/lib/best-for-labels"
import { CruiseFilters } from "./cruise-filters"

export interface CruiseCardData extends ProductCardData {
  guests?: string
  location?: string
  cabinCount?: number
}

interface CruiseGridProps {
  cruises: CruiseCardData[]
}

function CruiseGridInner({ cruises }: CruiseGridProps) {
  const ct = useTranslations("cruises")
  const tc = useTranslations("common")
  const { filtered } = useFilteredCruises(cruises)
  const router = useRouter()
  const pathname = usePathname()

  const clearFilters = useCallback(() => {
    router.replace(pathname, { scroll: false })
  }, [router, pathname])

  const bestForLabels = getBestForLabels(tc)

  return (
    <div className="mt-8 lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
      {/* Desktop sidebar — sticky, scrollable if tall */}
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
        <CruiseFilters totalCount={cruises.length} filteredCount={filtered.length} />
      </aside>

      {/* Main content column: mobile filter bar + product grid */}
      <div>
        {/* Mobile filter trigger bar — only visible below lg breakpoint */}
        <div className="lg:hidden">
          <CruiseFilters totalCount={cruises.length} filteredCount={filtered.length} />
        </div>

        {/* Results count — visible in main content area per D-06 */}
        <p className="mb-4 mt-4 text-sm text-muted-foreground lg:mt-0">
          {filtered.length === cruises.length
            ? ct("cruisesCount", { count: cruises.length })
            : ct("cruisesFiltered", { filtered: filtered.length, total: cruises.length })}
        </p>

        {filtered.length === 0 ? (
          <div className="mt-4 lg:mt-0">
            <EmptyState
              heading={ct("noResults")}
              body={tc("emptyStateBody")}
              clearLabel={tc("clearFilters")}
              onClearFilters={clearFilters}
            />
          </div>
        ) : (
          <StaggerGrid>
            {filtered.map((cruise, index) => (
              <StaggerGridItem key={cruise.slug}>
                <ProductCard
                  item={cruise}
                  href="/cruises"
                  fromLabel={tc("from")}
                  perGuestLabel={tc("perGuest")}
                  bestForLabels={bestForLabels}
                  // Mark the first row (desktop 3-col) as priority so the LCP image
                  // is preloaded instead of waiting for lazy hydration.
                  priority={index < 3}
                  meta={
                    <>
                      {cruise.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3.5" />
                          {cruise.location}
                        </span>
                      )}
                      {cruise.guests && (
                        <span className="flex items-center gap-1">
                          <Users className="size-3.5" />
                          {cruise.guests}
                        </span>
                      )}
                      {cruise.cabinCount && (
                        <span className="flex items-center gap-1">
                          {ct("cabinsCount", { count: cruise.cabinCount })}
                        </span>
                      )}
                    </>
                  }
                />
              </StaggerGridItem>
            ))}
          </StaggerGrid>
        )}
      </div>
    </div>
  )
}

export function CruiseGrid({ cruises }: CruiseGridProps) {
  return (
    <Suspense fallback={<ProductGridSkeleton />}>
      <CruiseGridInner cruises={cruises} />
    </Suspense>
  )
}
