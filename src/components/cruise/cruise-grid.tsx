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
}

export async function CruiseGrid({
  cruises,
  totalCount,
  filteredCount,
  featuredItem,
}: CruiseGridProps) {
  const ct = await getTranslations("cruises")
  const tc = await getTranslations("common")

  const bestForLabels = getBestForLabels(tc)

  return (
    <div className="mt-8 lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
      {/* Desktop sidebar — sticky, scrollable if tall */}
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:overscroll-contain">
        <CruiseFilters totalCount={totalCount} filteredCount={filteredCount} />
      </aside>

      {/* Main content column: mobile filter bar + product grid.
          Flows down the page naturally — making it sticky + overflow-auto
          (which we used to) nests a scroll inside the page scroll and produces
          a trapped-at-the-end feel once the grid is taller than the viewport. */}
      <div className="min-w-0">
        {/* Mobile filter trigger bar — only visible below lg breakpoint */}
        <div className="lg:hidden">
          <CruiseFilters totalCount={totalCount} filteredCount={filteredCount} />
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
