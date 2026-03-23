import type { LucideIcon } from "lucide-react"
import { FadeIn } from "@/components/animations/fade-in"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { PriceDisplay } from "./price-display"

export interface InquirySidebarProps {
  price: number
  pricePrefix?: string
  priceNote?: string
  description?: string
  features?: Array<{ icon: LucideIcon; label: string }>
  ctaLabel: string
  ctaHref?: string
  footnote?: string
  className?: string
}

export function InquirySidebar({
  price,
  pricePrefix,
  priceNote,
  description,
  features,
  ctaLabel,
  ctaHref,
  footnote,
  className,
}: InquirySidebarProps) {
  return (
    <FadeIn direction="up" delay={0.2} className={cn("lg:col-span-1", className)}>
      <Card className="sticky top-20">
        <CardHeader>
          <CardTitle>
            <PriceDisplay price={price} size="md" prefix={pricePrefix} suffix={priceNote} />
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent className="space-y-4">
          {features && features.length > 0 && (
            <ul className="space-y-2">
              {features.map((feature, index) => {
                const Icon = feature.icon
                return (
                  <li key={index} className="flex items-center gap-2">
                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="text-sm">{feature.label}</span>
                  </li>
                )
              })}
            </ul>
          )}
          <Button className="w-full" size="lg" asChild>
            <Link href={ctaHref ?? "/contact"}>{ctaLabel}</Link>
          </Button>
          {footnote && (
            <p className="text-center text-xs text-muted-foreground">{footnote}</p>
          )}
        </CardContent>
      </Card>
    </FadeIn>
  )
}
