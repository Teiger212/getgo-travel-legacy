import { Hotel, Utensils } from "lucide-react"
import { FadeIn } from "@/components/animations/fade-in"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"

type TourItineraryDay = {
  dayNumber?: number | null
  title?: string | null
  description?: string | null
  meals?: string | null
  accommodation?: string | null
}

type TourItineraryProps = {
  itinerary: TourItineraryDay[]
  heading: string
  dayLabel: string
}

export function TourItinerary({ itinerary, heading, dayLabel }: TourItineraryProps) {
  if (!itinerary || itinerary.length === 0) return null

  if (itinerary.length === 1) {
    const day = itinerary[0]
    return (
      <FadeIn direction="up">
        <h2 className="text-xl font-semibold text-foreground">{heading}</h2>
        <div className="mt-4">
          <span className="flex items-center gap-3">
            <Badge variant="outline" className="shrink-0">
              {dayLabel} {day.dayNumber}
            </Badge>
            <span className="font-medium">{day.title}</span>
          </span>
          {day.description && <p className="mt-3 text-muted-foreground">{day.description}</p>}
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
            {day.meals && (
              <span className="flex items-center gap-1.5">
                <Utensils className="size-3.5" />
                {day.meals}
              </span>
            )}
            {day.accommodation && (
              <span className="flex items-center gap-1.5">
                <Hotel className="size-3.5" />
                {day.accommodation}
              </span>
            )}
          </div>
        </div>
      </FadeIn>
    )
  }

  return (
    <FadeIn direction="up">
      <h2 className="text-xl font-semibold text-foreground">{heading}</h2>
      <Accordion type="single" collapsible className="mt-4">
        {itinerary.map((day, i) => (
          <AccordionItem key={day.dayNumber ?? i} value={`day-${day.dayNumber ?? i + 1}`}>
            <AccordionTrigger className="text-left">
              <span className="flex items-center gap-3">
                <Badge variant="outline" className="shrink-0">
                  {dayLabel} {day.dayNumber}
                </Badge>
                <span className="font-medium">{day.title}</span>
              </span>
            </AccordionTrigger>
            <AccordionContent>
              {day.description && <p className="mb-4 text-muted-foreground">{day.description}</p>}
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                {day.meals && (
                  <span className="flex items-center gap-1.5">
                    <Utensils className="size-3.5" />
                    {day.meals}
                  </span>
                )}
                {day.accommodation && (
                  <span className="flex items-center gap-1.5">
                    <Hotel className="size-3.5" />
                    {day.accommodation}
                  </span>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </FadeIn>
  )
}
