import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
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
import { sanityFetch } from "@/sanity/lib/fetch"
import {
  CRUISE_BY_SLUG_QUERY,
  CRUISE_SLUGS_QUERY,
} from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"
import { urlFor } from "@/sanity/lib/image"
import { PortableText } from "@/components/portable-text"

export const revalidate = 60

const fallbackCruise = {
  name: "Era Cruise",
  slug: "era-cruise",
  duration: "2 Days / 1 Night",
  price: 195,
  rating: 4.9,
  reviewCount: 487,
  guests: "Up to 40 guests",
  description:
    "Wake to sunrise over karst peaks from your private balcony. Explore Sung Sot Cave, cook Vietnamese spring rolls, and drift through the bay under a canopy of stars.",
  badge: "Top Rated",
  itinerary: [
    {
      dayTitle: "Day 1 — Ha Noi to Ha Long Bay",
      activities: [
        {
          time: "08:00",
          activity:
            "Pick-up from your hotel in Ha Noi Old Quarter. Comfortable shuttle with highway rest stop (3.5 hours).",
        },
        {
          time: "12:00",
          activity:
            "Board the Era Cruise at Tuan Chau Marina. Welcome drink and cruise briefing as we set sail into the bay.",
        },
        {
          time: "12:30",
          activity:
            "Lunch on board — fresh spring rolls, grilled prawns, and seasonal Vietnamese dishes while cruising past iconic limestone karsts.",
        },
        {
          time: "14:30",
          activity:
            "Guided visit to Sung Sot (Surprise) Cave. Walk through illuminated chambers with stalactites formed over millions of years.",
        },
        {
          time: "16:00",
          activity:
            "Kayaking through Luon Cave and its hidden lagoon, or swim off the ship's platform in the warm bay waters.",
        },
        {
          time: "18:00",
          activity:
            "Vietnamese cooking class — learn to make fresh spring rolls with the ship's chef on the sundeck.",
        },
        {
          time: "19:30",
          activity:
            "Sunset BBQ dinner on the top deck. Squid fishing afterwards for the adventurous.",
        },
      ],
    },
    {
      dayTitle: "Day 2 — Sunrise, Tai Chi & Return",
      activities: [
        {
          time: "06:00",
          activity:
            "Optional tai chi session on the sundeck as the sun rises over the karst peaks.",
        },
        {
          time: "07:00",
          activity:
            "Breakfast with bay views — Vietnamese pho, fresh fruit, pastries, and coffee.",
        },
        {
          time: "08:30",
          activity:
            "Visit Ti Top Island. Climb 400 steps to the panoramic viewpoint or relax on the crescent beach below.",
        },
        {
          time: "10:00",
          activity:
            "Check out of cabins. Brunch served while cruising back to the marina.",
        },
        {
          time: "11:30",
          activity:
            "Disembark at Tuan Chau Marina. Shuttle back to Ha Noi (arrive approximately 15:00).",
        },
      ],
    },
  ],
  cabinTypes: [
    {
      name: "Deluxe Balcony Cabin",
      slug: "deluxe",
      subtitle: "private balcony",
      description:
        "Thoughtfully designed with local hardwood furnishings, a king-size bed with premium linens, en-suite bathroom with rain shower, individually controlled air conditioning, and a private balcony with two chairs overlooking the bay. Perfect for couples.",
      size: "26m\u00B2",
      price: 195,
      amenities: [],
    },
    {
      name: "Premium Suite",
      slug: "premium",
      subtitle: "wraparound balcony",
      description:
        "The finest accommodation on board. A separate living area, oversized bathroom with soaking tub, king-size bed facing the bay, wraparound balcony with daybed, and complimentary minibar. Located on the upper deck for the best views.",
      size: "38m\u00B2",
      price: 320,
      amenities: [],
    },
    {
      name: "Family Cabin",
      slug: "family",
      subtitle: "connecting door option",
      description:
        "Designed with families in mind. One king bed and one single bed (or two singles on request), private balcony, en-suite bathroom, and the option to connect two cabins via an interior door. Children under 5 sail free.",
      size: "32m\u00B2",
      price: 175,
      amenities: [],
    },
  ],
  bookingFeatures: [
    "20 cabins, boutique vessel",
    "All meals included",
    "Ha Noi hotel pick-up & drop-off",
    "Kayaking, cave visit, cooking class",
  ],
  fullDescriptionHtml: [
    "The Era Cruise is a boutique vessel designed for travelers who want an intimate Ha Long Bay experience without the crowds. With just 20 cabins, each featuring a private balcony and floor-to-ceiling windows, you will feel the bay come alive around you from the moment you step aboard.",
    "Your journey includes a guided exploration of Sung Sot Cave — one of the largest and most spectacular grottoes in Ha Long Bay — a hands-on Vietnamese cooking class with the ship's chef, kayaking through hidden lagoons, and an evening of stargazing from the panoramic sundeck.",
    "Meals on board are a highlight: fresh seafood sourced from local fishing villages, traditional Vietnamese dishes, and a sunset BBQ on the top deck that our guests consistently call unforgettable.",
  ],
}

const bookingFeatureIcons = [Ship, Utensils, MapPin, Anchor]

export async function generateStaticParams() {
  const slugs = await sanityFetch<{ slug: string }[]>({
    query: CRUISE_SLUGS_QUERY,
    tags: ["cruise"],
  })

  if (slugs?.length > 0) {
    return slugs.map((s) => ({ slug: s.slug }))
  }

  return [{ slug: "era-cruise" }]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const cruise = await sanityFetch<SanityCruise | null>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug },
    tags: ["cruise"],
  })

  if (cruise?.seo) {
    return {
      title:
        cruise.seo.metaTitle ||
        `${cruise.name} — ${cruise.duration} | GetGo Travel`,
      description:
        cruise.seo.metaDescription || cruise.description,
    }
  }

  if (cruise) {
    return {
      title: `${cruise.name} — ${cruise.duration} | GetGo Travel`,
      description: cruise.description,
    }
  }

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

  const sanityCruise = await sanityFetch<SanityCruise | null>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug },
    tags: ["cruise"],
  })

  const cruise = sanityCruise || (slug === "era-cruise" ? fallbackCruise : null)

  if (!cruise) {
    notFound()
  }

  const itinerary = cruise.itinerary?.length
    ? cruise.itinerary
    : fallbackCruise.itinerary
  const cabinTypes = cruise.cabinTypes?.length
    ? cruise.cabinTypes
    : fallbackCruise.cabinTypes
  const bookingFeatures = cruise.bookingFeatures?.length
    ? cruise.bookingFeatures
    : fallbackCruise.bookingFeatures

  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Gallery */}
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="relative aspect-[16/10] rounded-xl bg-neutral-200 sm:col-span-2 sm:row-span-2">
            {"mainImage" in cruise && cruise.mainImage ? (
              <Image
                src={urlFor(cruise.mainImage).width(800).height(500).url()}
                alt={cruise.name}
                fill
                className="rounded-xl object-cover"
                sizes="(max-width: 640px) 100vw, 50vw"
                priority
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-neutral-400">
                <Camera className="mr-2 size-6" />
                Main cruise photo
              </div>
            )}
          </div>
          {"gallery" in cruise && cruise.gallery?.length ? (
            cruise.gallery.slice(0, 4).map((img, i) => (
              <div
                key={i}
                className="hidden aspect-[4/3] rounded-xl bg-neutral-200 sm:block sm:relative"
              >
                <Image
                  src={urlFor(img).width(400).height(300).url()}
                  alt={`${cruise.name} gallery ${i + 1}`}
                  fill
                  className="rounded-xl object-cover"
                  sizes="25vw"
                />
              </div>
            ))
          ) : (
            <>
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
                <span className="text-sm text-neutral-400">
                  Kayaking activity
                </span>
              </div>
            </>
          )}
        </div>

        {/* Cruise Header */}
        <div className="mt-10 grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              {cruise.badge && <Badge>{cruise.badge}</Badge>}
              <Badge variant="outline">Verified</Badge>
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              {cruise.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-neutral-600">
              <span className="flex items-center gap-1">
                <Clock className="size-4" />
                {cruise.duration}
              </span>
              <span className="flex items-center gap-1">
                <Star className="size-4 fill-current text-amber-500" />
                {cruise.rating} ({cruise.reviewCount} reviews)
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-4" />
                {cruise.guests}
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
              {"fullDescription" in cruise && cruise.fullDescription ? (
                <div className="mt-4">
                  <PortableText value={cruise.fullDescription} />
                </div>
              ) : (
                <>
                  {fallbackCruise.fullDescriptionHtml.map((paragraph, i) => (
                    <p
                      key={i}
                      className="mt-3 leading-relaxed text-neutral-600"
                    >
                      {paragraph}
                    </p>
                  ))}
                </>
              )}
            </div>

            <Separator className="my-8" />

            {/* Itinerary */}
            <h2 className="text-xl font-semibold text-neutral-900">
              Itinerary
            </h2>
            <Accordion type="single" collapsible className="mt-4">
              {itinerary.map((day, dayIndex) => (
                <AccordionItem key={dayIndex} value={`day-${dayIndex + 1}`}>
                  <AccordionTrigger className="text-base font-medium">
                    {day.dayTitle}
                  </AccordionTrigger>
                  <AccordionContent>
                    <ul className="space-y-3 text-neutral-600">
                      {day.activities.map((activity, actIndex) => (
                        <li key={actIndex} className="flex items-start gap-2">
                          <span className="mt-1 text-xs font-medium text-neutral-400">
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

            <Separator className="my-8" />

            {/* Cabin Types */}
            <h2 className="text-xl font-semibold text-neutral-900">
              Cabin Types
            </h2>
            <Tabs
              defaultValue={cabinTypes[0]?.slug || "deluxe"}
              className="mt-4"
            >
              <TabsList>
                {cabinTypes.map((cabin) => (
                  <TabsTrigger key={cabin.slug} value={cabin.slug}>
                    {cabin.name}
                  </TabsTrigger>
                ))}
              </TabsList>
              {cabinTypes.map((cabin) => (
                <TabsContent key={cabin.slug} value={cabin.slug}>
                  <Card className="mt-4">
                    <CardHeader>
                      <CardTitle>{cabin.name}</CardTitle>
                      <CardDescription>
                        {cabin.size
                          ? `${cabin.size} with ${cabin.subtitle || "private balcony"}`
                          : cabin.subtitle || ""}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {"image" in cabin && cabin.image ? (
                        <div className="relative mb-4 aspect-[16/9] rounded-lg bg-neutral-200">
                          <Image
                            src={urlFor(cabin.image)
                              .width(700)
                              .height(394)
                              .url()}
                            alt={cabin.name}
                            fill
                            className="rounded-lg object-cover"
                            sizes="(max-width: 1024px) 100vw, 66vw"
                          />
                        </div>
                      ) : (
                        <div className="mb-4 flex aspect-[16/9] items-center justify-center rounded-lg bg-neutral-200 text-sm text-neutral-400">
                          {cabin.name} photo
                        </div>
                      )}
                      <p className="text-sm leading-relaxed text-neutral-600">
                        {cabin.description}
                      </p>
                      {cabin.amenities?.length > 0 && (
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {cabin.amenities.map((amenity) => (
                            <li key={amenity}>
                              <Badge variant="outline" className="text-xs">
                                {amenity}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="mt-4 text-lg font-bold text-neutral-900">
                        From ${cabin.price}{" "}
                        <span className="text-sm font-normal text-neutral-500">
                          / guest
                        </span>
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          </div>

          {/* Booking Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle className="text-2xl">
                  From ${cruise.price}
                  <span className="text-sm font-normal text-neutral-500">
                    {" "}
                    / guest
                  </span>
                </CardTitle>
                <CardDescription>
                  All-inclusive: meals, activities, transfers from Ha Noi
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  {bookingFeatures.map((feature, i) => {
                    const Icon = bookingFeatureIcons[i] || Anchor
                    return (
                      <div key={i} className="flex items-center gap-2">
                        <Icon className="size-4 text-neutral-500" />
                        <span>{feature}</span>
                      </div>
                    )
                  })}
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
