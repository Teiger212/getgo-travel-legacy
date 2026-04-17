"use client"

import { format } from "date-fns"
import type { LucideIcon } from "lucide-react"
import { Calendar as CalendarIcon, Minus, Plus } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useCallback, useState } from "react"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { FadeIn } from "@/components/animations/fade-in"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { usePathname, useRouter } from "@/i18n/navigation"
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
  showDatePicker?: boolean
  showGuestPicker?: boolean
  datePickerLabels?: {
    checkInDate: string
    selectDate: string
  }
  guestPickerLabels?: {
    guests: string
    decrease: string
    increase: string
  }
}

export function InquirySidebar({
  price,
  pricePrefix,
  priceNote,
  description,
  features,
  ctaLabel,
  ctaHref = "/contact",
  inquiryType,
  product,
  footnote,
  className,
  showDatePicker,
  showGuestPicker,
  datePickerLabels,
  guestPickerLabels,
}: InquirySidebarProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [calendarOpen, setCalendarOpen] = useState(false)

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

  // Build the CTA href with date/guest params appended
  const buildCtaHref = () => {
    const base = ctaHref
    const sep = base.includes("?") ? "&" : "?"
    const params = new URLSearchParams()
    if (checkinParam) params.set("checkin", checkinParam)
    if (guestsParam) params.set("guests", guestsParam)
    const extra = params.toString()
    return extra ? `${base}${sep}${extra}` : base
  }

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

          {showDatePicker && datePickerLabels && (
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-muted-foreground">
                {datePickerLabels.checkInDate}
              </p>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "h-11 w-full justify-start text-left font-normal",
                      !checkIn && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 size-4" />
                    {checkIn ? format(checkIn, "PPP") : datePickerLabels.selectDate}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={checkIn}
                    onSelect={(date) => {
                      setParam("checkin", date ? format(date, "yyyy-MM-dd") : "")
                      setCalendarOpen(false)
                    }}
                    disabled={(date) => date < new Date()}
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}

          {showGuestPicker && guestPickerLabels && (
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-muted-foreground">
                {guestPickerLabels.guests}
              </p>
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  onClick={() => setParam("guests", String(Math.max(1, guests - 1)))}
                  disabled={guests <= 1}
                  aria-label={guestPickerLabels.decrease}
                >
                  <Minus className="size-3.5" />
                </Button>
                <span
                  className="min-w-8 text-center text-sm font-semibold"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {guests}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  onClick={() => setParam("guests", String(Math.min(20, guests + 1)))}
                  disabled={guests >= 20}
                  aria-label={guestPickerLabels.increase}
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
            </div>
          )}

          <ContactCtaButton
            href={buildCtaHref()}
            label={ctaLabel}
            surface="inquiry_sidebar"
            inquiryType={inquiryType}
            product={product}
            guests={guestsParam ?? undefined}
            checkin={checkinParam || undefined}
            buttonProps={{ className: "w-full", size: "lg" }}
          />
          {footnote && <p className="text-center text-xs text-muted-foreground">{footnote}</p>}
        </CardContent>
      </Card>
    </FadeIn>
  )
}
