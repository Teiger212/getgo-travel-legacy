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

  return (
    <>
      <CruiseFilters totalCount={cruises.length} filteredCount={filtered.length} />

      {filtered.length === 0 ? (
        <EmptyState
          heading={ct("noResults")}
          body={tc("emptyStateBody")}
          clearLabel={tc("clearFilters")}
          onClearFilters={clearFilters}
        />
      ) : (
        <StaggerGrid>
          {filtered.map((cruise) => (
            <StaggerGridItem key={cruise.slug}>
              <ProductCard
                item={cruise}
                href="/cruises"
                fromLabel={tc("from")}
                perGuestLabel={tc("perGuest")}
                bestForLabels={bestForLabels}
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
                      <span className="flex items-center gap-1">{cruise.cabinCount} cabins</span>
                    )}
                  </>
                }
              />
            </StaggerGridItem>
          ))}
        </StaggerGrid>
      )}
    </>
  )
}

export function CruiseGrid({ cruises }: CruiseGridProps) {
  return (
    <Suspense fallback={<ProductGridSkeleton />}>
      <CruiseGridInner cruises={cruises} />
    </Suspense>
  )
}
