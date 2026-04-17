import { MapPin, Star } from "lucide-react"
import Image from "next/image"
import type { ReactNode } from "react"
import { BestForBadge } from "@/components/shared/best-for-badge"
import { ProductCardBadgeLabel } from "@/components/shared/product-card-badge-label"
import { ProductCardCruiseAreaLabel } from "@/components/shared/product-card-cruise-area-label"
import { ProductCardDuration } from "@/components/shared/product-card-duration"
import { ProductCardLocationLabel } from "@/components/shared/product-card-location-label"
import { SaveButton } from "@/components/shortlist/save-button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Link } from "@/i18n/navigation"
import type { BaseProduct } from "@/sanity/types"

export type { BaseProduct }

export interface ProductCardData {
  /** Sanity _id — required for shortlist save affordance. Optional only for fixtures/legacy callers. */
  id?: string
  /** Discriminator for shortlist + analytics. Optional only for fixtures/legacy callers. */
  productType?: "cruise" | "tour"
  name: string
  slug: string
  imageUrl: string
  lqip?: string
  /** Canonical trip length in days. Used by ProductCardDuration to render localized display. */
  durationDays: number
  /** Optional overnight count used by the formatter for "X Days / Y Nights" display. */
  durationNights?: number | null
  price: number
  rating?: number
  reviewCount?: number
  description: string
  /** Canonical badge enum ID (e.g. "bestSeller"). Display string resolved via badge.* i18n keys by ProductCardBadgeLabel. */
  badge?: string
  highlights?: string[]
  /** Raw region ID (e.g. "halong"), not a pre-translated label. Translation happens in the render subcomponent. Used by tours. */
  regionId?: string
  /** Raw embarkation area display string (e.g. "Lan Ha Bay", "Mekong Delta"). Used by cruises — takes precedence over regionId when set. */
  cruiseArea?: string
  bestFor?: string[]
}

interface ProductCardProps {
  item: ProductCardData
  /** URL prefix — e.g. "/cruises" or "/tours" */
  href: string
  /** Extra metadata rendered between duration and rating */
  meta?: ReactNode
  fromLabel: string
  perGuestLabel: string
  bestForLabels?: Record<string, string>
  /** When true, the card's image is marked priority for LCP (eager + fetchpriority=high).
   *  Use on the first row of a catalogue grid (typically first 3 cards). */
  priority?: boolean
}

export function ProductCard({
  item,
  href,
  meta,
  fromLabel,
  perGuestLabel,
  bestForLabels,
  priority,
}: ProductCardProps) {
  const cardHref =
    item.price > 0
      ? `${href}/${item.slug}`
      : `/contact?product=${encodeURIComponent(item.name)}&type=${item.productType ?? "cruise"}`

  return (
    <Link href={cardHref} data-testid="product-card" className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden pt-0 transition-all duration-300 hover:shadow-lg motion-safe:hover:-translate-y-1">
        <div className="relative aspect-[16/10] overflow-hidden">
          <Image
            src={item.imageUrl}
            alt={item.name || ""}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority={priority}
            {...(item.lqip ? { placeholder: "blur" as const, blurDataURL: item.lqip } : {})}
          />
          {item.id && item.productType && (
            <SaveButton
              product={{
                id: item.id,
                slug: item.slug,
                productType: item.productType,
                name: item.name,
              }}
              surface="card"
            />
          )}
          {item.badge && (
            <Badge className="absolute left-3 top-3 bg-primary text-primary-foreground">
              <ProductCardBadgeLabel badge={item.badge} />
            </Badge>
          )}
        </div>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">{item.name}</CardTitle>
          <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
            <ProductCardDuration days={item.durationDays} nights={item.durationNights} />
            {item.rating != null && item.rating > 0 && (
              <span className="flex items-center gap-1">
                <Star className="size-3.5 fill-golden-hour text-golden-hour" />
                {item.rating}
                {item.reviewCount != null && ` (${item.reviewCount})`}
              </span>
            )}
            {item.cruiseArea ? (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" />
                <ProductCardCruiseAreaLabel cruiseArea={item.cruiseArea} />
              </span>
            ) : item.regionId ? (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" />
                <ProductCardLocationLabel regionId={item.regionId} />
              </span>
            ) : null}
            {meta}
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col">
          {item.highlights && item.highlights.length > 0 ? (
            <ul className="space-y-1">
              {item.highlights.slice(0, 3).map((highlight) => (
                <li key={highlight} className="text-sm font-normal text-muted-foreground">
                  • {highlight}
                </li>
              ))}
            </ul>
          ) : (
            <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
          )}
          <div className="mt-auto flex items-center justify-between border-t border-border/50 pt-4">
            {item.price > 0 ? (
              <div>
                <span className="text-xs text-muted-foreground">{fromLabel} </span>
                <span className="text-xl font-bold text-foreground">${item.price}</span>
                <span className="text-xs text-muted-foreground"> {perGuestLabel}</span>
              </div>
            ) : (
              <span className="text-sm font-semibold text-emerald-bay group-hover:underline">
                Inquire for pricing →
              </span>
            )}
          </div>
          {item.bestFor && item.bestFor.length > 0 && bestForLabels && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {item.bestFor.slice(0, 3).map((tag) => (
                <BestForBadge key={tag} label={bestForLabels[tag] ?? tag} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
