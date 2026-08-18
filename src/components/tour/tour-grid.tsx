import { getTranslations } from "next-intl/server"
import { EmptyState } from "@/components/shared/empty-state"
import { FeaturedHeroCard } from "@/components/shared/featured-hero-card"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { RevealableGrid } from "@/components/shared/revealable-grid"
import { StaggerGridItem } from "@/components/shared/stagger-grid"
import { getBestForLabels } from "@/lib/best-for-labels"
import { TourFilters } from "./tour-filters"

export interface TourCardData extends ProductCardData {
  durationDays: number
  regions?: string[]
  highlights?: string[]
}

interface TourGridProps {
  tours: TourCardData[]
  totalCount: number
  filteredCount: number
  featuredItem?: ProductCardData | null
  lockedFilters?: string[]
}

export async function TourGrid({
  tours,
  totalCount,
  filteredCount,
  featuredItem,
  lockedFilters,
}: TourGridProps) {
  const t = await getTranslations("tours")
  const tc = await getTranslations("common")

  const bestForLabels = getBestForLabels(tc)

  return (
    <div className="mt-8 lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
      {/* Sticky, scrollable sidebar. No overscroll-contain so scroll chains to
          the page at the end of the filter list — footer stays reachable. */}
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
        <TourFilters
          totalCount={totalCount}
          filteredCount={filteredCount}
          lockedFilters={lockedFilters}
        />
      </aside>

      {/* Main content column: bounded + internal scroll, wheel chains to the
          page at the edges (no overscroll-contain) so footer stays reachable. */}
      <div className="min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-3">
        <div className="lg:hidden">
          <TourFilters
            totalCount={totalCount}
            filteredCount={filteredCount}
            lockedFilters={lockedFilters}
          />
        </div>

        {featuredItem && (
          <FeaturedHeroCard
            item={featuredItem}
            href="/tours"
            editorPickLabel={tc("editorsPick")}
            viewLabel={tc("viewThisTour")}
            fromLabel={tc("from")}
            perGuestLabel={tc("perGuest")}
          />
        )}

        {tours.length === 0 ? (
          <div className="mt-4 lg:mt-0">
            <EmptyState
              heading={t("noResults")}
              body={tc("emptyStateBody")}
              clearLabel={tc("clearFilters")}
            />
          </div>
        ) : (
          <RevealableGrid
            cards={tours.map((tour, index) => (
              <StaggerGridItem key={tour.slug}>
                <ProductCard
                  item={{
                    ...tour,
                    regionId: tour.regions?.[0],
                  }}
                  href="/tours"
                  fromLabel={tc("from")}
                  inquireLabel={tc("inquireForPricing")}
                  perGuestLabel={tc("perGuest")}
                  bestForLabels={bestForLabels}
                  priority={index < 3}
                />
              </StaggerGridItem>
            ))}
          />
        )}
      </div>
    </div>
  )
}
