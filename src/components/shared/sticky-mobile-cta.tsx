"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"

interface StickyMobileCTAProps {
  price: number
  pricePrefix: string
  priceNote: string
  ctaLabel: string
  ctaHref: string
  heroSentinelId?: string
}

export function StickyMobileCTA({
  price,
  pricePrefix,
  priceNote,
  ctaLabel,
  ctaHref,
  heroSentinelId = "hero-sentinel",
}: StickyMobileCTAProps) {
  const [visible, setVisible] = useState(false)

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
      <div>
        <span className="text-sm font-medium text-muted-foreground">{pricePrefix} </span>
        <span className="text-xl font-semibold">${price}</span>
        <span className="text-sm text-muted-foreground"> {priceNote}</span>
      </div>
      <Button size="lg" asChild className="h-11">
        <Link href={ctaHref}>{ctaLabel}</Link>
      </Button>
    </div>
  )
}
