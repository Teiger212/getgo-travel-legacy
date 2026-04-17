import type { LucideIcon } from "lucide-react"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { FadeIn } from "@/components/animations/fade-in"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
  inquiryType?: string
  product?: string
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
  inquiryType,
  product,
  footnote,
  className,
}: InquirySidebarProps) {
  return (
    <FadeIn direction="up" delay={0.2} className={cn("lg:col-span-1", className)}>
      <Card className="sticky top-20">
        {(price > 0 || description) && (
          <CardHeader>
            {price > 0 && (
              <CardTitle>
                <PriceDisplay price={price} size="md" prefix={pricePrefix} suffix={priceNote} />
              </CardTitle>
            )}
            {description && <CardDescription>{description}</CardDescription>}
          </CardHeader>
        )}
        <CardContent className={cn("space-y-4", price <= 0 && !description && "pt-6")}>
          {features && features.length > 0 && (
            <ul className="space-y-2">
              {features.map((feature) => {
                const Icon = feature.icon
                const featureKey = `${feature.label}-${Icon.displayName ?? Icon.name ?? "icon"}`
                return (
                  <li key={featureKey} className="flex items-center gap-2">
                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="text-sm">{feature.label}</span>
                  </li>
                )
              })}
            </ul>
          )}
          <ContactCtaButton
            href={ctaHref ?? "/contact"}
            label={ctaLabel}
            surface="inquiry_sidebar"
            inquiryType={inquiryType}
            product={product}
            buttonProps={{ className: "w-full", size: "lg" }}
          />
          {footnote && <p className="text-center text-xs text-muted-foreground">{footnote}</p>}
        </CardContent>
      </Card>
    </FadeIn>
  )
}
