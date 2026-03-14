import type { Metadata } from "next"
import Link from "next/link"
import {
  Star,
  Clock,
  Users,
  Anchor,
  MapPin,
  Ship,
  Utensils,
  Camera,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"

export function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Metadata {
  return {
    title: "Era Cruise — 2 Days / 1 Night | GetGo Travel",
    description:
      "Explore Ha Long Bay aboard the Era Cruise. Private balcony cabins, Sung Sot Cave, Vietnamese cooking class, and stargazing from the sundeck. From $195/guest.",
  }
}

export default async function CruiseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Gallery Placeholder */}
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="relative aspect-[16/10] rounded-xl bg-neutral-200 sm:col-span-2 sm:row-span-2">
            <div className="absolute inset-0 flex items-center justify-center text-neutral-400">
              <Camera className="mr-2 size-6" />
              Main cruise photo
            </div>
          </div>
          <div className="hidden aspect-[4/3] rounded-xl bg-neutral-200 sm:flex sm:items-center sm:justify-center">
            <span className="text-sm text-neutral-400">Cabin interior</span>
          </div>
          <div className="hidden aspect-[4/3] rounded-xl bg-neutral-200 sm:flex sm:items-center sm:justify-center">
            <span className="text-sm text-neutral-400">Sundeck view</span>
          </div>
          <div className="hidden aspect-[4/3] rounded-xl bg-neutral-200 sm:flex sm:items-center sm:justify-center">
            <span className="text-sm text-neutral-400">Dining area</span>
          </div>
          <div className="hidden aspect-[4/3] rounded-xl bg-neutral-200 sm:flex sm:items-center sm:justify-center">
            <span className="text-sm text-neutral-400">Kayaking activity</span>
          </div>
        </div>

        {/* Cruise Header */}
        <div className="mt-10 grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Top Rated</Badge>
              <Badge variant="outline">Verified</Badge>
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              Era Cruise
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-neutral-600">
              <span className="flex items-center gap-1">
                <Clock className="size-4" />
                2 Days / 1 Night
              </span>
              <span className="flex items-center gap-1">
                <Star className="size-4 fill-current text-amber-500" />
                4.9 (487 reviews)
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-4" />
                Up to 40 guests
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="size-4" />
                Ha Long Bay
              </span>
            </div>

            <Separator className="my-8" />

            {/* Description */}
            <div className="prose max-w-none">
              <h2 className="text-xl font-semibold text-neutral-900">
                About This Cruise
              </h2>
              <p className="mt-4 leading-relaxed text-neutral-600">
                The Era Cruise is a boutique vessel designed for travelers who
                want an intimate Ha Long Bay experience without the crowds.
                With just 20 cabins, each featuring a private balcony and
                floor-to-ceiling windows, you will feel the bay come alive
                around you from the moment you step aboard.
              </p>
              <p className="mt-3 leading-relaxed text-neutral-600">
                Your journey includes a guided exploration of Sung Sot Cave
                — one of the largest and most spectacular grottoes in Ha Long
                Bay — a hands-on Vietnamese cooking class with the ship's chef,
                kayaking through hidden lagoons, and an evening of stargazing
                from the panoramic sundeck.
              </p>
              <p className="mt-3 leading-relaxed text-neutral-600">
                Meals on board are a highlight: fresh seafood sourced from local
                fishing villages, traditional Vietnamese dishes, and a sunset
                BBQ on the top deck that our guests consistently call
                unforgettable.
              </p>
            </div>

            <Separator className="my-8" />

            {/* Itinerary */}
            <h2 className="text-xl font-semibold text-neutral-900">
              Itinerary
            </h2>
            <Accordion type="single" collapsible className="mt-4">
              <AccordionItem value="day-1">
                <AccordionTrigger className="text-base font-medium">
                  Day 1 — Ha Noi to Ha Long Bay
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-3 text-neutral-600">
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        08:00
                      </span>
                      Pick-up from your hotel in Ha Noi Old Quarter. Comfortable
                      shuttle with highway rest stop (3.5 hours).
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        12:00
                      </span>
                      Board the Era Cruise at Tuan Chau Marina. Welcome drink
                      and cruise briefing as we set sail into the bay.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        12:30
                      </span>
                      Lunch on board — fresh spring rolls, grilled prawns, and
                      seasonal Vietnamese dishes while cruising past iconic
                      limestone karsts.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        14:30
                      </span>
                      Guided visit to Sung Sot (Surprise) Cave. Walk through
                      illuminated chambers with stalactites formed over millions
                      of years.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        16:00
                      </span>
                      Kayaking through Luon Cave and its hidden lagoon, or swim
                      off the ship's platform in the warm bay waters.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        18:00
                      </span>
                      Vietnamese cooking class — learn to make fresh spring
                      rolls with the ship's chef on the sundeck.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        19:30
                      </span>
                      Sunset BBQ dinner on the top deck. Squid fishing
                      afterwards for the adventurous.
                    </li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="day-2">
                <AccordionTrigger className="text-base font-medium">
                  Day 2 — Sunrise, Tai Chi & Return
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-3 text-neutral-600">
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        06:00
                      </span>
                      Optional tai chi session on the sundeck as the sun rises
                      over the karst peaks.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        07:00
                      </span>
                      Breakfast with bay views — Vietnamese pho, fresh fruit,
                      pastries, and coffee.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        08:30
                      </span>
                      Visit Ti Top Island. Climb 400 steps to the panoramic
                      viewpoint or relax on the crescent beach below.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        10:00
                      </span>
                      Check out of cabins. Brunch served while cruising back to
                      the marina.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 text-xs font-medium text-neutral-400">
                        11:30
                      </span>
                      Disembark at Tuan Chau Marina. Shuttle back to Ha Noi
                      (arrive approximately 15:00).
                    </li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <Separator className="my-8" />

            {/* Cabin Types */}
            <h2 className="text-xl font-semibold text-neutral-900">
              Cabin Types
            </h2>
            <Tabs defaultValue="deluxe" className="mt-4">
              <TabsList>
                <TabsTrigger value="deluxe">Deluxe Balcony</TabsTrigger>
                <TabsTrigger value="premium">Premium Suite</TabsTrigger>
                <TabsTrigger value="family">Family Cabin</TabsTrigger>
              </TabsList>
              <TabsContent value="deluxe">
                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle>Deluxe Balcony Cabin</CardTitle>
                    <CardDescription>
                      26m&sup2; with private balcony
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-[16/9] rounded-lg bg-neutral-200 flex items-center justify-center text-sm text-neutral-400 mb-4">
                      Cabin photo
                    </div>
                    <p className="text-sm leading-relaxed text-neutral-600">
                      Thoughtfully designed with local hardwood furnishings,
                      a king-size bed with premium linens, en-suite bathroom
                      with rain shower, individually controlled air
                      conditioning, and a private balcony with two chairs
                      overlooking the bay. Perfect for couples.
                    </p>
                    <p className="mt-4 text-lg font-bold text-neutral-900">
                      From $195 <span className="text-sm font-normal text-neutral-500">/ guest</span>
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="premium">
                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle>Premium Suite</CardTitle>
                    <CardDescription>
                      38m&sup2; with wraparound balcony
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-[16/9] rounded-lg bg-neutral-200 flex items-center justify-center text-sm text-neutral-400 mb-4">
                      Suite photo
                    </div>
                    <p className="text-sm leading-relaxed text-neutral-600">
                      The finest accommodation on board. A separate living
                      area, oversized bathroom with soaking tub, king-size bed
                      facing the bay, wraparound balcony with daybed, and
                      complimentary minibar. Located on the upper deck for
                      the best views.
                    </p>
                    <p className="mt-4 text-lg font-bold text-neutral-900">
                      From $320 <span className="text-sm font-normal text-neutral-500">/ guest</span>
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="family">
                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle>Family Cabin</CardTitle>
                    <CardDescription>
                      32m&sup2; with connecting door option
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-[16/9] rounded-lg bg-neutral-200 flex items-center justify-center text-sm text-neutral-400 mb-4">
                      Family cabin photo
                    </div>
                    <p className="text-sm leading-relaxed text-neutral-600">
                      Designed with families in mind. One king bed and one
                      single bed (or two singles on request), private balcony,
                      en-suite bathroom, and the option to connect two cabins
                      via an interior door. Children under 5 sail free.
                    </p>
                    <p className="mt-4 text-lg font-bold text-neutral-900">
                      From $175 <span className="text-sm font-normal text-neutral-500">/ guest</span>
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Booking Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle className="text-2xl">
                  From $195
                  <span className="text-sm font-normal text-neutral-500">
                    {" "}/ guest
                  </span>
                </CardTitle>
                <CardDescription>
                  All-inclusive: meals, activities, transfers from Ha Noi
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Ship className="size-4 text-neutral-500" />
                    <span>20 cabins, boutique vessel</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Utensils className="size-4 text-neutral-500" />
                    <span>All meals included</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="size-4 text-neutral-500" />
                    <span>Ha Noi hotel pick-up & drop-off</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Anchor className="size-4 text-neutral-500" />
                    <span>Kayaking, cave visit, cooking class</span>
                  </div>
                </div>
                <Button className="w-full" size="lg" asChild>
                  <Link href="/contact">Inquire Now</Link>
                </Button>
                <p className="text-center text-xs text-neutral-500">
                  No payment required. Our team will get back to you within 2
                  hours.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  )
}
