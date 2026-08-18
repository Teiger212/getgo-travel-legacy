import { Users } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { EmptyState } from "@/components/shared/empty-state"
import { FeaturedHeroCard } from "@/components/shared/featured-hero-card"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { RevealableGrid } from "@/components/shared/revealable-grid"
import { StaggerGridItem } from "@/components/shared/stagger-grid"
import { getBestForLabels } from "@/lib/best-for-labels"
import { CruiseFilters } from "./cruise-filters"

export interface CruiseCardData extends ProductCardData {
  /** Localized group size display, pulled from cruiseTranslation.groupSize. */
  groupSize?: string
  cabinCount?: number
}

interface CruiseGridProps {
  cruises: CruiseCardData[]
  totalCount: number
  filteredCount: number
  featuredItem?: ProductCardData | null
  lockedFilters?: string[]
}

export async function CruiseGrid({
  cruises,
  totalCount,
  filteredCount,
  featuredItem,
  lockedFilters,
}: CruiseGridProps) {
  const ct = await getTranslations("cruises")
  const tc = await getTranslations("common")

  const bestForLabels = getBestForLabels(tc)

  return (
    <div className="mt-8 lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
      {/* Desktop sidebar — sticky, scrollable if tall.
          No overscroll-contain: once the user scrolls past the filter list,
          the page takes over and the footer becomes reachable. */}
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
        <CruiseFilters
          totalCount={totalCount}
          filteredCount={filteredCount}
          lockedFilters={lockedFilters}
        />
      </aside>

      {/* Main content column: mobile filter bar + product grid.
          Bounded height with internal scroll so the page stays compact and the
          footer is a short scroll away, not a full catalogue's worth of scroll.
          No overscroll-contain — letting the wheel chain to the page at the
          grid's bottom edge is what makes the footer actually reachable. */}
      <div className="min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-3">
        <div className="lg:hidden">
          <CruiseFilters
            totalCount={totalCount}
            filteredCount={filteredCount}
            lockedFilters={lockedFilters}
          />
        </div>

        {featuredItem && (
          <FeaturedHeroCard
            item={featuredItem}
            href="/cruises"
            editorPickLabel={tc("editorsPick")}
            viewLabel={tc("viewThisCruise")}
            fromLabel={tc("from")}
            perGuestLabel={tc("perGuest")}
          />
        )}

        {cruises.length === 0 ? (
          <div className="mt-4 lg:mt-0">
            <EmptyState
              heading={ct("noResults")}
              body={tc("emptyStateBody")}
              clearLabel={tc("clearFilters")}
            />
          </div>
        ) : (
          <RevealableGrid
            cards={cruises.map((cruise, index) => (
              <StaggerGridItem key={cruise.slug}>
                <ProductCard
                  item={cruise}
                  href="/cruises"
                  fromLabel={tc("from")}
                  inquireLabel={tc("inquireForPricing")}
                  perGuestLabel={tc("perGuest")}
                  bestForLabels={bestForLabels}
                  priority={index < 3}
                  meta={
                    <>
                      {cruise.groupSize && (
                        <span className="flex items-center gap-1">
                          <Users className="size-3.5" />
                          {cruise.groupSize}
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
          />
        )}
      </div>
    </div>
  )
}
