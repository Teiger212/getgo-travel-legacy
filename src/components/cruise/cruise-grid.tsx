"use client"

import { Suspense } from "react"
import { Users } from "lucide-react"
import { CruiseFilters, useFilteredCruises } from "./cruise-filters"
import { useTranslations } from "next-intl"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { StaggerGrid, StaggerGridItem } from "@/components/shared/stagger-grid"

export interface CruiseCardData extends ProductCardData {
  guests: string
}

interface CruiseGridProps {
  cruises: CruiseCardData[]
}

function CruiseGridInner({ cruises }: CruiseGridProps) {
  const ct = useTranslations("cruises")
  const { filtered } = useFilteredCruises(cruises)

  return (
    <>
      <CruiseFilters
        totalCount={cruises.length}
        filteredCount={filtered.length}
      />

      {filtered.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-lg text-muted-foreground">
            {ct("noResults")}
          </p>
        </div>
      ) : (
        <StaggerGrid>
          {filtered.map((cruise) => (
            <StaggerGridItem key={cruise.slug}>
              <ProductCard
                item={cruise}
                href="/cruises"
                meta={
                  <span className="flex items-center gap-1">
                    <Users className="size-3.5" />
                    {cruise.guests}
                  </span>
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
    <Suspense fallback={null}>
      <CruiseGridInner cruises={cruises} />
    </Suspense>
  )
}
