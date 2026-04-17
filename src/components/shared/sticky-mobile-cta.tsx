"use client"

import { format } from "date-fns"
import { Calendar as CalendarIcon, Minus, Plus } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useLocale } from "next-intl"
import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Link, usePathname, useRouter } from "@/i18n/navigation"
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
  showPickers?: boolean
  pickerLabels?: {
    checkInDate: string
    selectDate: string
    guests: string
    decrease: string
    increase: string
    continueLabel: string
  }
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
  showPickers,
  pickerLabels,
}: StickyMobileCTAProps) {
  const [visible, setVisible] = useState(false)
  const locale = useLocale()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()

  const checkinParam = searchParams.get("checkin") ?? ""
  const guestsParam = searchParams.get("guests")
  const guests = guestsParam ? Number(guestsParam) : 2
  const checkIn = checkinParam ? new Date(checkinParam) : undefined

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) params.set(key, value)
      else params.delete(key)
      const query = params.toString()
      router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false })
    },
    [searchParams, router, pathname],
  )

  const buildHref = () => {
    const base = ctaHref
    const sep = base.includes("?") ? "&" : "?"
    const params = new URLSearchParams()
    if (checkinParam) params.set("checkin", checkinParam)
    if (guestsParam) params.set("guests", guestsParam)
    const extra = params.toString()
    return extra ? `${base}${sep}${extra}` : base
  }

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

  const href = buildHref()

  // Simple mode — no pickers, just price + CTA link
  if (!showPickers || !pickerLabels) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-40 flex min-h-16 items-center justify-between border-t bg-background px-4 pb-safe lg:hidden">
        <div>
          <span className="text-sm font-medium text-muted-foreground">{pricePrefix} </span>
          <span className="text-xl font-semibold">${price}</span>
          <span className="text-sm text-muted-foreground"> {priceNote}</span>
        </div>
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

  // Picker mode — CTA opens a bottom sheet with date + guest pickers
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 flex min-h-16 items-center justify-between border-t bg-background px-4 pb-safe lg:hidden">
      {price > 0 && (
        <div>
          <span className="text-sm font-medium text-muted-foreground">{pricePrefix} </span>
          <span className="text-xl font-semibold">${price}</span>
          <span className="text-sm text-muted-foreground"> {priceNote}</span>
        </div>
      )}
      <Sheet>
        <SheetTrigger asChild>
          <Button size="lg" className="h-11">
            {ctaLabel}
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-2xl px-4 pb-4">
          <SheetHeader className="px-0">
            <SheetTitle>{ctaLabel}</SheetTitle>
            <SheetDescription className="sr-only">
              Select your travel dates and group size
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-5 py-2">
            {/* Date Picker */}
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-muted-foreground">
                {pickerLabels.checkInDate}
              </p>
              <Button
                variant="outline"
                className="h-11 w-full justify-start text-left font-normal"
                onClick={() => {
                  /* Calendar renders inline below */
                }}
              >
                <CalendarIcon className="mr-2 size-4" />
                {checkIn ? format(checkIn, "PPP") : pickerLabels.selectDate}
              </Button>
              <Calendar
                mode="single"
                selected={checkIn}
                onSelect={(date) => {
                  setParam("checkin", date ? format(date, "yyyy-MM-dd") : "")
                }}
                disabled={(date) => date < new Date()}
                className="mx-auto"
              />
            </div>

            {/* Guest Counter — label + controls on same row */}
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">{pickerLabels.guests}</p>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-10"
                  onClick={() => setParam("guests", String(Math.max(1, guests - 1)))}
                  disabled={guests <= 1}
                  aria-label={pickerLabels.decrease}
                >
                  <Minus className="size-4" />
                </Button>
                <span className="min-w-6 text-center text-lg font-semibold" aria-live="polite">
                  {guests}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-10"
                  onClick={() => setParam("guests", String(Math.min(20, guests + 1)))}
                  disabled={guests >= 20}
                  aria-label={pickerLabels.increase}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>

            {/* Continue CTA */}
            <Button size="lg" className="h-12 w-full" asChild>
              <Link
                href={href}
                onClick={() =>
                  trackContactCtaClick({
                    attribution: readAttributionState(),
                    checkin: checkinParam || undefined,
                    destinationPath: href,
                    guests: guestsParam ?? undefined,
                    inquiryType,
                    locale,
                    pagePath: pathname,
                    product,
                    surface: "sticky_mobile_cta_sheet",
                  })
                }
              >
                {pickerLabels.continueLabel}
              </Link>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
