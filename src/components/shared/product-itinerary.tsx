import { Hotel, Utensils } from "lucide-react"
import { FadeIn } from "@/components/animations/fade-in"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"

type ItineraryActivity = {
  time?: string | null
  activity?: string | null
}

export type ProductItineraryDay = {
  /** Tours have explicit dayNumber; cruises fall back to array index. */
  dayNumber?: number | null
  title?: string | null
  /** Tour-only narrative; cruises don't render this. */
  description?: string | null
  meals?: string | null
  accommodation?: string | null
  activities?: ItineraryActivity[] | null
}

type ProductItineraryProps = {
  itinerary: ProductItineraryDay[]
  heading: string
  /** When set, renders a "Day N" badge before each day title. */
  dayLabel?: string
}

function ActivityList({ activities }: { activities?: ItineraryActivity[] | null }) {
  if (!activities || activities.length === 0) return null
  return (
    <ul className="space-y-4 text-muted-foreground">
      {activities.map((activity, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="mt-0.5 shrink-0 text-xs font-medium text-muted-foreground/60 tabular-nums">
            {activity.time}
          </span>
          <span>{activity.activity}</span>
        </li>
      ))}
    </ul>
  )
}

function MealsAccommodation({ day }: { day: ProductItineraryDay }) {
  if (!day.meals && !day.accommodation) return null
  return (
    <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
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
  )
}

function DayBody({ day }: { day: ProductItineraryDay }) {
  return (
    <div className="space-y-5 py-2">
      {day.description && <p className="text-muted-foreground">{day.description}</p>}
      <ActivityList activities={day.activities} />
      <MealsAccommodation day={day} />
    </div>
  )
}

function DayHeader({
  day,
  index,
  dayLabel,
}: {
  day: ProductItineraryDay
  index: number
  dayLabel?: string
}) {
  const number = day.dayNumber ?? index + 1
  return (
    <span className="flex items-center gap-3 text-left">
      {dayLabel && (
        <Badge variant="outline" className="shrink-0">
          {dayLabel} {number}
        </Badge>
      )}
      {dayLabel && day.title && <span className="sr-only">: </span>}
      {day.title && <span className="font-medium">{day.title}</span>}
    </span>
  )
}

export function ProductItinerary({ itinerary, heading, dayLabel }: ProductItineraryProps) {
  if (!itinerary || itinerary.length === 0) return null

  if (itinerary.length === 1) {
    const day = itinerary[0]
    return (
      <FadeIn direction="up">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">{heading}</h2>
        <div className="mt-6">
          <DayHeader day={day} index={0} dayLabel={dayLabel} />
          <div className="mt-4">
            <DayBody day={day} />
          </div>
        </div>
      </FadeIn>
    )
  }

  const firstDayValue = `day-${itinerary[0].dayNumber ?? 1}`

  return (
    <FadeIn direction="up">
      <h2 className="text-2xl font-semibold tracking-tight text-foreground">{heading}</h2>
      <Accordion type="single" collapsible defaultValue={firstDayValue} className="mt-6 space-y-2">
        {itinerary.map((day, i) => (
          <AccordionItem
            key={day.dayNumber ?? i}
            value={`day-${day.dayNumber ?? i + 1}`}
            className="border-b-0"
          >
            <AccordionTrigger className="py-4 hover:no-underline">
              <DayHeader day={day} index={i} dayLabel={dayLabel} />
            </AccordionTrigger>
            <AccordionContent className="pb-6">
              <DayBody day={day} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </FadeIn>
  )
}
