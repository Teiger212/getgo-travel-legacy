import { Hotel, Utensils } from "lucide-react"
import { FadeIn } from "@/components/animations/fade-in"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"

type TourItineraryActivity = {
  time?: string | null
  activity?: string | null
}

type TourItineraryDay = {
  dayNumber?: number | null
  title?: string | null
  description?: string | null
  meals?: string | null
  accommodation?: string | null
  activities?: TourItineraryActivity[] | null
}

type TourItineraryProps = {
  itinerary: TourItineraryDay[]
  heading: string
  dayLabel: string
}

function DayBody({ day }: { day: TourItineraryDay }) {
  return (
    <>
      {day.description && <p className="mb-4 text-muted-foreground">{day.description}</p>}
      {day.activities && day.activities.length > 0 && (
        <ul className="mb-4 space-y-3 text-muted-foreground">
          {day.activities.map((activity, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1 text-xs font-medium text-muted-foreground/60">
                {activity.time}
              </span>
              {activity.activity}
            </li>
          ))}
        </ul>
      )}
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
    </>
  )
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
          <div className="mt-3">
            <DayBody day={day} />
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
              <DayBody day={day} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </FadeIn>
  )
}
