"use client"

import { Clock, Star } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Link } from "@/i18n/navigation"
import type { BaseProduct } from "@/sanity/types"

export type { BaseProduct }

export interface ProductCardData {
  name: string
  slug: string
  imageUrl: string
  lqip?: string
  duration: string
  price: number
  rating?: number
  reviewCount?: number
  description: string
  badge?: string
}

interface ProductCardProps {
  item: ProductCardData
  /** URL prefix — e.g. "/cruises" or "/tours" */
  href: string
  /** Extra metadata rendered between duration and rating */
  meta?: ReactNode
}

export function ProductCard({ item, href, meta }: ProductCardProps) {
  const t = useTranslations("common")

  return (
    <Card className="group h-full overflow-hidden pt-0 transition-all duration-300 motion-safe:hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={item.imageUrl}
          alt={item.name}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          {...(item.lqip ? { placeholder: "blur" as const, blurDataURL: item.lqip } : {})}
        />
        {item.badge && (
          <Badge className="absolute left-3 top-3 bg-primary text-primary-foreground">
            {item.badge}
          </Badge>
        )}
      </div>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{item.name}</CardTitle>
        <CardDescription className="flex flex-wrap gap-3 text-sm">
          <span className="flex items-center gap-1">
            <Clock className="size-3.5" />
            {item.duration}
          </span>
          {item.rating != null && (
            <span className="flex items-center gap-1">
              <Star className="size-3.5 fill-golden-hour text-golden-hour" />
              {item.rating}
              {item.reviewCount != null && ` (${item.reviewCount})`}
            </span>
          )}
          {meta}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm text-muted-foreground">{t("from")} </span>
            <span className="text-xl font-bold">${item.price}</span>
            <span className="text-sm text-muted-foreground"> {t("perGuest")}</span>
          </div>
          <Button asChild size="sm">
            <Link href={`${href}/${item.slug}`}>{t("viewDetails")}</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
