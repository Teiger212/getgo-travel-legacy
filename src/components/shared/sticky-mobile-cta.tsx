"use client"

import { useLocale } from "next-intl"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Link, usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackContactCtaClick } from "@/lib/analytics/events"

interface StickyMobileCTAProps {
  price: number
  pricePrefix: string
  priceNote: string
  ctaLabel: string
  ctaHref: string
  heroSentinelId?: string
  inquiryType?: string
  product?: string
}

export function StickyMobileCTA({
  price,
  pricePrefix,
  priceNote,
  ctaLabel,
  ctaHref,
  heroSentinelId = "hero-sentinel",
  inquiryType,
  product,
}: StickyMobileCTAProps) {
  const [visible, setVisible] = useState(false)
  const locale = useLocale()
  const pathname = usePathname()

  useEffect(() => {
    const sentinel = document.getElementById(heroSentinelId)
    if (!sentinel) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(!entry.isIntersecting)
      },
      { threshold: 0 },
    )

    observer.observe(sentinel)

    return () => {
      observer.disconnect()
    }
  }, [heroSentinelId])

  if (!visible) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 flex min-h-16 items-center justify-between border-t bg-background px-4 pb-safe lg:hidden">
      {price > 0 && (
        <div>
          <span className="text-sm font-medium text-muted-foreground">{pricePrefix} </span>
          <span className="text-xl font-semibold">${price}</span>
          <span className="text-sm text-muted-foreground"> {priceNote}</span>
        </div>
      )}
      <Button size="lg" asChild className="h-11">
        <Link
          href={ctaHref}
          onClick={() =>
            trackContactCtaClick({
              attribution: readAttributionState(),
              destinationPath: ctaHref,
              inquiryType,
              locale,
              pagePath: pathname,
              product,
              surface: "sticky_mobile_cta",
            })
          }
        >
          {ctaLabel}
        </Link>
      </Button>
    </div>
  )
}
