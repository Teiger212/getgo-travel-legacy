// Disabled at launch — we're inquiry-only until direct booking ships.
// To re-enable: uncomment the body below and restore the import in
// cruises/[slug]/page.tsx.

/*
"use client"

import { format } from "date-fns"
import { Calendar as CalendarIcon, Minus, Plus } from "lucide-react"
import { useLocale } from "next-intl"
import { useCallback, useState } from "react"
import { PriceDisplay } from "@/components/shared/price-display"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { usePathname, useRouter } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackContactCtaClick } from "@/lib/analytics/events"
import { cn } from "@/lib/utils"
import { useClientSearchParams } from "@/lib/use-client-search-params"

interface CabinType {
  name: string
  slug: string
  size?: string
  price: number
}

interface BookingStubLabels {
  from: string
  perGuest: string
  bookNow: string
  noPaymentNote: string
  selectDate: string
  checkInDate: string
  guests: string
  cabinType: string
  decreaseGuests: string
  increaseGuests: string
}

interface BookingStubProps {
  cruiseName: string
  cruiseSlug: string
  price: number
  cabinTypes: CabinType[]
  labels: BookingStubLabels
}

export function BookingStub({
  cruiseName,
  cruiseSlug,
  price,
  cabinTypes,
  labels,
}: BookingStubProps) {
  const searchParams = useClientSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const locale = useLocale()

  const defaultCabin = cabinTypes[0]?.slug ?? ""
  const selectedCabin = searchParams.get("cabin") ?? defaultCabin
  const guestsParam = searchParams.get("guests")
  const guests = guestsParam ? Number(guestsParam) : 2
  const checkinParam = searchParams.get("checkin") ?? ""

  const [calendarOpen, setCalendarOpen] = useState(false)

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

  const handleDateSelect = useCallback(
    (date: Date | undefined) => {
      if (date) {
        setParam("checkin", format(date, "yyyy-MM-dd"))
      } else {
        setParam("checkin", "")
      }
      setCalendarOpen(false)
    },
    [setParam],
  )

  const handleDecreaseGuests = useCallback(() => {
    setParam("guests", String(Math.max(1, guests - 1)))
  }, [guests, setParam])

  const handleIncreaseGuests = useCallback(() => {
    setParam("guests", String(Math.min(20, guests + 1)))
  }, [guests, setParam])

  const handleBookNow = useCallback(() => {
    const contactParams = new URLSearchParams({
      product: cruiseName,
      type: "cruise",
      cabin: selectedCabin,
      guests: String(guests),
    })
    if (checkinParam) {
      contactParams.set("checkin", checkinParam)
    }
    const destinationPath = `/contact?${contactParams.toString()}`
    trackContactCtaClick({
      attribution: readAttributionState(),
      cabin: selectedCabin,
      checkin: checkinParam,
      destinationPath,
      guests: String(guests),
      inquiryType: "cruise",
      locale,
      pagePath: pathname,
      product: cruiseName,
      surface: "booking_stub",
    })
    router.push({ pathname: "/contact", query: Object.fromEntries(contactParams.entries()) })
  }, [checkinParam, cruiseName, guests, locale, pathname, router, selectedCabin])

  const selectedCabinData = cabinTypes.find((c) => c.slug === selectedCabin) ?? cabinTypes[0]
  const displayPrice = selectedCabinData?.price ?? price
  const cabinInputName = `cabin-${cruiseSlug || "selection"}`

  return (
    <Card className="sticky top-20 hidden lg:block">
      <CardHeader className="pb-4">
        {displayPrice > 0 && (
          <PriceDisplay
            price={displayPrice}
            size="md"
            prefix={labels.from}
            suffix={labels.perGuest}
          />
        )}
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-muted-foreground">{labels.checkInDate}</p>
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
                {checkIn ? format(checkIn, "PPP") : labels.selectDate}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto p-0">
              <Calendar
                mode="single"
                selected={checkIn}
                onSelect={handleDateSelect}
                disabled={(date) => date < new Date()}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-medium text-muted-foreground">{labels.guests}</p>
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={handleDecreaseGuests}
              disabled={guests <= 1}
              aria-label={labels.decreaseGuests}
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
              onClick={handleIncreaseGuests}
              disabled={guests >= 20}
              aria-label={labels.increaseGuests}
            >
              <Plus className="size-3.5" />
            </Button>
          </div>
        </div>

        {cabinTypes.length > 0 && (
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-muted-foreground">
              {labels.cabinType}
            </legend>
            <div className="space-y-2 lg:space-y-3">
              {cabinTypes.map((cabin) => {
                const isSelected = cabin.slug === selectedCabin
                const cabinKey = cabin.slug || cabin.name
                const inputId = `${cabinInputName}-${cabinKey}`
                return (
                  <label
                    key={cabinKey}
                    htmlFor={inputId}
                    className={cn(
                      "block cursor-pointer rounded-lg border p-3 transition-colors focus-within:ring-2 focus-within:ring-primary",
                      isSelected
                        ? "ring-2 ring-primary border-primary"
                        : "border-border hover:border-primary/50",
                    )}
                  >
                    <input
                      id={inputId}
                      type="radio"
                      name={cabinInputName}
                      value={cabin.slug}
                      checked={isSelected}
                      onChange={() => setParam("cabin", cabin.slug)}
                      className="sr-only"
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{cabin.name}</span>
                      <span className="text-sm font-semibold">${cabin.price}</span>
                    </div>
                    {cabin.size && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{cabin.size}</p>
                    )}
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

        <div>
          <Button className="h-12 w-full" size="lg" onClick={handleBookNow}>
            {labels.bookNow}
          </Button>
          <p className="mt-2 text-center text-sm text-muted-foreground">{labels.noPaymentNote}</p>
        </div>
      </CardContent>
    </Card>
  )
}
*/
