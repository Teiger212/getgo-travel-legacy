"use client"

import { format } from "date-fns"
import { Calendar as CalendarIcon, Minus, Plus } from "lucide-react"
import { useCallback, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { usePathname, useRouter } from "@/i18n/navigation"
import { PriceDisplay } from "@/components/shared/price-display"
import { cn } from "@/lib/utils"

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
  cruiseSlug: _cruiseSlug,
  price,
  cabinTypes,
  labels,
}: BookingStubProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const defaultCabin = cabinTypes[0]?.slug ?? ""
  const selectedCabin = searchParams.get("cabin") ?? defaultCabin
  const guestsParam = searchParams.get("guests")
  const checkinParam = searchParams.get("checkin") ?? ""

  const [guests, setGuests] = useState<number>(guestsParam ? Number(guestsParam) : 2)
  const [calendarOpen, setCalendarOpen] = useState(false)

  const checkIn = checkinParam ? new Date(checkinParam) : undefined

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) params.set(key, value)
      else params.delete(key)
      router.replace(`${pathname}?${params.toString()}` as never, { scroll: false })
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
    const next = Math.max(1, guests - 1)
    setGuests(next)
    setParam("guests", String(next))
  }, [guests, setParam])

  const handleIncreaseGuests = useCallback(() => {
    const next = Math.min(20, guests + 1)
    setGuests(next)
    setParam("guests", String(next))
  }, [guests, setParam])

  const handleBookNow = useCallback(() => {
    const contactParams = new URLSearchParams({
      product: encodeURIComponent(cruiseName),
      type: "cruise",
      cabin: selectedCabin,
      guests: String(guests),
    })
    if (checkinParam) {
      contactParams.set("checkin", checkinParam)
    }
    router.push(`/contact?${contactParams.toString()}` as never)
  }, [cruiseName, selectedCabin, guests, checkinParam, router])

  const selectedCabinData = cabinTypes.find((c) => c.slug === selectedCabin) ?? cabinTypes[0]
  const displayPrice = selectedCabinData?.price ?? price

  return (
    <Card className="sticky top-20 hidden lg:block">
      <CardHeader className="pb-4">
        <PriceDisplay
          price={displayPrice}
          size="md"
          prefix={labels.from}
          suffix={labels.perGuest}
        />
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Date Picker */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">{labels.checkInDate}</p>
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

        {/* Guest Counter */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">{labels.guests}</p>
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={handleDecreaseGuests}
              disabled={guests <= 1}
              aria-label="Decrease guests"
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
              aria-label="Increase guests"
            >
              <Plus className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Cabin Selector */}
        {cabinTypes.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">{labels.cabinType}</p>
            <div className="space-y-2" role="radiogroup" aria-label={labels.cabinType}>
              {cabinTypes.map((cabin) => {
                const isSelected = cabin.slug === selectedCabin
                return (
                  <div
                    key={cabin.slug}
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={0}
                    className={cn(
                      "cursor-pointer rounded-lg border p-3 transition-colors",
                      isSelected
                        ? "ring-2 ring-primary border-primary"
                        : "border-border hover:border-primary/50",
                    )}
                    onClick={() => setParam("cabin", cabin.slug)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        setParam("cabin", cabin.slug)
                      }
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{cabin.name}</span>
                      <span className="text-sm font-semibold">${cabin.price}</span>
                    </div>
                    {cabin.size && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{cabin.size}</p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* CTA Button */}
        <div>
          <Button className="h-12 w-full" size="lg" onClick={handleBookNow}>
            {labels.bookNow}
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">{labels.noPaymentNote}</p>
        </div>
      </CardContent>
    </Card>
  )
}
