import { FadeIn } from "@/components/animations/fade-in"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

type CruiseItineraryDay = {
  title?: string | null
  activities?: { time?: string | null; activity?: string | null }[] | null
}

type CruiseItineraryProps = {
  itinerary: CruiseItineraryDay[]
  heading: string
}

export function CruiseItinerary({ itinerary, heading }: CruiseItineraryProps) {
  if (!itinerary || itinerary.length === 0) return null

  if (itinerary.length === 1) {
    const day = itinerary[0]
    return (
      <FadeIn>
        <h2 className="text-xl font-semibold text-foreground">{heading}</h2>
        {day.title && <p className="mt-4 text-base font-medium">{day.title}</p>}
        <ul className="mt-3 space-y-3 text-muted-foreground">
          {(day.activities ?? []).map((activity, actIndex) => (
            <li key={actIndex} className="flex items-start gap-2">
              <span className="mt-1 text-xs font-medium text-muted-foreground/60">
                {activity.time}
              </span>
              {activity.activity}
            </li>
          ))}
        </ul>
      </FadeIn>
    )
  }

  return (
    <FadeIn>
      <h2 className="text-xl font-semibold text-foreground">{heading}</h2>
      <Accordion type="single" collapsible className="mt-4">
        {itinerary.map((day, dayIndex) => (
          <AccordionItem key={dayIndex} value={`day-${dayIndex + 1}`}>
            <AccordionTrigger className="text-base font-medium">{day.title}</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-3 text-muted-foreground">
                {(day.activities ?? []).map((activity, actIndex) => (
                  <li key={actIndex} className="flex items-start gap-2">
                    <span className="mt-1 text-xs font-medium text-muted-foreground/60">
                      {activity.time}
                    </span>
                    {activity.activity}
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </FadeIn>
  )
}
