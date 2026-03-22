"use client"

import { MapPin, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import { Suspense } from "react"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { ProductGridSkeleton } from "@/components/shared/product-grid-skeleton"
import { StaggerGrid, StaggerGridItem } from "@/components/shared/stagger-grid"
import { useFilteredCruises } from "@/hooks/use-filtered-cruises"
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
  const { filtered } = useFilteredCruises(cruises)

  return (
    <>
      <CruiseFilters totalCount={cruises.length} filteredCount={filtered.length} />

      {filtered.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-lg text-muted-foreground">{ct("noResults")}</p>
        </div>
      ) : (
        <StaggerGrid>
          {filtered.map((cruise) => (
            <StaggerGridItem key={cruise.slug}>
              <ProductCard
                item={cruise}
                href="/cruises"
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
