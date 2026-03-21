import { Anchor, Camera, Clock, MapPin, Ship, Star, Users, Utensils } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { FadeIn } from "@/components/animations"
import { ImageGallery } from "@/components/cruise/image-gallery"
import { JsonLdScript } from "next-seo"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { PortableText } from "@/components/portable-text"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Link } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { generateTourProductJsonLd } from "@/lib/structured-data"
import { isSanityConfigured } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { CRUISE_BY_SLUG_QUERY, CRUISE_SLUGS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

export const revalidate = 60

type FallbackCruise = {
  name: string
  slug: string
  duration: string
  price: number
  rating: number
  reviewCount: number
  guests: string
  description: string
  badge?: string
  itinerary: { dayTitle: string; activities: { time: string; activity: string }[] }[]
  cabinTypes: {
    name: string
    slug: string
    subtitle?: string
    description: string
    size?: string
    price: number
    amenities: string[]
  }[]
  bookingFeatures: string[]
  fullDescriptionHtml: string[]
}

const fallbackCruises: Record<string, FallbackCruise> = {
  "selina-cruise": {
    name: "Selina Cruise",
    slug: "selina-cruise",
    duration: "1 Day",
    price: 35,
    rating: 4.8,
    reviewCount: 186,
    guests: "Up to 45 guests",
    description:
      "A full-day Ha Long Bay adventure featuring kayaking through Luon Cave, exploring Sung Sot Cave, swimming at Titov Island, and a sunset party on the sundeck with fresh seafood lunch on board.",
    badge: "Best Seller",
    itinerary: [
      {
        dayTitle: "Day 1 — Ha Long Bay Cruise",
        activities: [
          {
            time: "07:45–08:45",
            activity:
              "Hotel pick-up in Ha Noi Old Quarter. Transfer by limousine or shuttle bus via the express highway (approx. 2.5 hours).",
          },
          { time: "09:45–10:00", activity: "Short break for breakfast and personal needs." },
          {
            time: "11:15–11:30",
            activity: "Visit Pearl Farm Workshop — learn about Mikimoto pearl cultivation.",
          },
          {
            time: "12:00–12:30",
            activity: "Board cruise at Ha Long Harbor. Welcome drink and itinerary briefing.",
          },
          {
            time: "12:30",
            activity:
              "Lunch on board — set-menu buffet served while cruising among the islands of Ha Long Bay and Bai Tu Long Bay.",
          },
          {
            time: "14:00",
            activity:
              "Kayaking or sampan rowing at Luon Cave — paddle the silent waters or ride a local sampan through the cave's hidden lake.",
          },
          {
            time: "15:00",
            activity:
              "Exploring Sung Sot (Surprise) Cave — about one hour to explore this spectacular grotto.",
          },
          {
            time: "16:00",
            activity:
              "Visit Titov Island — swimming on the beach and trekking to Titov peak for panoramic photos.",
          },
          {
            time: "17:00",
            activity:
              "Sunset party on the sundeck — tea-break with fruits, snacks, and wine while watching the sunset.",
          },
          {
            time: "18:00–18:30",
            activity: "Disembark and limousine ride back to Ha Noi via express highway.",
          },
          { time: "21:00–21:30", activity: "Drop-off at your hotel. Service ended." },
        ],
      },
    ],
    cabinTypes: [],
    bookingFeatures: [
      "All-inclusive lunch buffet",
      "Kayaking or sampan at Luon Cave",
      "Sung Sot Cave exploration",
      "Titov Island beach & viewpoint",
      "Ha Noi hotel pick-up available",
    ],
    fullDescriptionHtml: [
      "The Selina Cruise offers a perfect full-day Ha Long Bay experience, taking you through the most iconic sights of the UNESCO World Heritage Site. From the moment you board at Ha Long Harbor, you will be immersed in the stunning landscape of towering limestone karsts and emerald waters.",
      "Your journey includes kayaking through the serene waters of Luon Cave, exploring the magnificent chambers of Sung Sot (Surprise) Cave, and relaxing on the beach at Titov Island with the option to trek to the summit for panoramic views of the entire bay.",
      "The day ends with a sunset party on the sundeck — fruits, snacks, and wine as the sky turns gold over the karst peaks. Multiple transfer options available from Ha Noi Old Quarter or direct from Ha Long Harbor.",
    ],
  },
  "otis-cruise": {
    name: "Otis Cruise",
    slug: "otis-cruise",
    duration: "1 Day",
    price: 33,
    rating: 4.7,
    reviewCount: 142,
    guests: "Up to 45 guests",
    description:
      "Cruise through Ha Long Bay and Lan Ha Bay with stops at Dark and Bright Cave for kayaking, Titov Island for swimming and panoramic views, plus an all-inclusive seafood buffet lunch.",
    badge: "Great Value",
    itinerary: [
      {
        dayTitle: "Day 1 — Ha Long Bay Cruise",
        activities: [
          {
            time: "08:00–08:30",
            activity:
              "Pick up at hotel in Ha Noi Old Quarter. Depart on the new highway (Ha Noi–Hai Phong–Quang Ninh).",
          },
          { time: "10:00", activity: "Short rest stop in Hai Duong for local food and shopping." },
          {
            time: "11:45–12:00",
            activity: "Arrive at Tuan Chau Marina Port. Tour guide assists with boarding.",
          },
          { time: "12:00–12:30", activity: "Board cruise, welcome drink, and safety briefing." },
          {
            time: "12:30",
            activity: "Buffet lunch on board while cruising past the iconic limestone karsts.",
          },
          {
            time: "14:00",
            activity: "Kayaking at Dark and Bright Cave — explore hidden lagoons and caves.",
          },
          {
            time: "15:00",
            activity: "Visit Sung Sot (Surprise) Cave — guided tour of the spectacular grotto.",
          },
          {
            time: "16:00",
            activity: "Titov Island — swimming, beach relaxation, and panoramic hilltop views.",
          },
          { time: "17:00", activity: "Sunset tea party on the sundeck with snacks and drinks." },
          { time: "18:00", activity: "Disembark and transfer back to Ha Noi." },
          { time: "21:00–21:30", activity: "Drop-off at your hotel." },
        ],
      },
    ],
    cabinTypes: [],
    bookingFeatures: [
      "All-inclusive buffet lunch",
      "Kayaking at Dark and Bright Cave",
      "Sung Sot Cave exploration",
      "Titov Island beach & viewpoint",
      "Ha Noi hotel pick-up available",
    ],
    fullDescriptionHtml: [
      "The Otis Cruise is one of the best-value day cruises on Ha Long Bay, offering all the must-see highlights at an unbeatable price. Board at Tuan Chau Marina and cruise through the heart of the bay's most spectacular limestone formations.",
      "Highlights include kayaking through the mystical Dark and Bright Cave, a guided exploration of Sung Sot Cave, and free time at Titov Island for swimming and hiking to the panoramic viewpoint.",
    ],
  },
  "sunlight-grand-cruise": {
    name: "Sunlight Grand Cruise",
    slug: "sunlight-grand-cruise",
    duration: "1 Day",
    price: 40,
    rating: 4.9,
    reviewCount: 215,
    guests: "Up to 45 guests",
    description:
      "A premium day cruise featuring visits to Sung Sot Cave, kayaking at Luon Cave, Titov Island beach and summit trek, with a deluxe buffet lunch and multiple transfer options from Ha Noi.",
    badge: "Premium",
    itinerary: [
      {
        dayTitle: "Day 1 — Ha Long Bay Cruise",
        activities: [
          {
            time: "08:00–08:30",
            activity:
              "Pick up at hotels in Ha Noi Old Quarter. Depart to Ha Long Bay by expressway (approx. 3 hours) with a short 15–30 min break.",
          },
          {
            time: "11:30–12:00",
            activity:
              "Arrive at the harbor. Welcome drink and start your day trip through the World Heritage sites.",
          },
          {
            time: "12:00",
            activity:
              "Deluxe buffet lunch on board while cruising past the iconic limestone karsts of Ha Long Bay.",
          },
          {
            time: "14:00",
            activity:
              "Kayaking at Luon Cave — paddle through the cave into a hidden lagoon surrounded by karst cliffs.",
          },
          {
            time: "15:00",
            activity:
              "Sung Sot (Surprise) Cave — guided tour through one of Ha Long Bay's largest and most spectacular caves.",
          },
          {
            time: "16:00",
            activity:
              "Titov Island — swim on the beach or trek to the summit for panoramic bay views.",
          },
          { time: "17:00", activity: "Sunset tea party on the sundeck with refreshments." },
          { time: "18:00–18:30", activity: "Disembark and transfer back to Ha Noi." },
          { time: "21:00–21:30", activity: "Drop-off at your hotel." },
        ],
      },
    ],
    cabinTypes: [],
    bookingFeatures: [
      "Deluxe buffet lunch",
      "Kayaking at Luon Cave",
      "Sung Sot Cave exploration",
      "Titov Island beach & summit",
      "Multiple transfer options from Ha Noi",
    ],
    fullDescriptionHtml: [
      "The Sunlight Grand Cruise is a premium day cruise experience on Ha Long Bay, combining the bay's most iconic attractions with superior onboard service and a deluxe buffet lunch.",
      "Choose from multiple transfer options including shuttle bus, limousine, or luxury D-Car from Ha Noi Old Quarter, or meet directly at Ha Long Harbor. The cruise visits Sung Sot Cave, offers kayaking at Luon Cave, and includes free time at Titov Island.",
    ],
  },
  "reina-cruise": {
    name: "Reina Cruise",
    slug: "reina-cruise",
    duration: "1 Day",
    price: 35,
    rating: 4.8,
    reviewCount: 128,
    guests: "Up to 45 guests",
    description:
      "Explore Ha Long Bay's highlights including pearl farm visits, kayaking at Luon Cave, Sung Sot Cave exploration, and Titov Island beach time with a sunset tea party on the sundeck.",
    itinerary: [
      {
        dayTitle: "Day 1 — Ha Long Bay Cruise",
        activities: [
          {
            time: "07:45–08:45",
            activity:
              "Hotel pick-up in Ha Noi Old Quarter. Transfer by limousine or shuttle bus via the express highway (approx. 2.5 hours).",
          },
          { time: "09:45–10:00", activity: "Short break for breakfast and personal needs." },
          {
            time: "11:15–11:30",
            activity: "Visit Pearl Farm Workshop — learn about pearl cultivation techniques.",
          },
          {
            time: "12:00–12:30",
            activity: "Board cruise at Ha Long Harbor. Welcome drink and itinerary briefing.",
          },
          {
            time: "12:30",
            activity: "Lunch on board — set-menu buffet while cruising among the islands.",
          },
          { time: "14:00", activity: "Kayaking or sampan rowing at Luon Cave." },
          { time: "15:00", activity: "Exploring Sung Sot (Surprise) Cave." },
          {
            time: "16:00",
            activity: "Visit Titov Island — swimming and trekking to the panoramic viewpoint.",
          },
          {
            time: "17:00",
            activity: "Sunset tea party on the sundeck with fruits, snacks, and drinks.",
          },
          { time: "18:00–18:30", activity: "Disembark and transfer back to Ha Noi." },
          { time: "21:00–21:30", activity: "Drop-off at your hotel." },
        ],
      },
    ],
    cabinTypes: [],
    bookingFeatures: [
      "All-inclusive lunch",
      "Kayaking at Luon Cave",
      "Sung Sot Cave exploration",
      "Titov Island",
      "Ha Noi hotel pick-up available",
    ],
    fullDescriptionHtml: [
      "The Reina Cruise delivers a comprehensive day cruise through Ha Long Bay's most iconic sights. Board at Ha Long Harbor and spend the day cruising past towering limestone karsts, exploring caves, and relaxing on island beaches.",
    ],
  },
  "sunlight-crystal-cruise": {
    name: "Sunlight Crystal Cruise",
    slug: "sunlight-crystal-cruise",
    duration: "1 Day",
    price: 38,
    rating: 4.8,
    reviewCount: 167,
    guests: "Up to 45 guests",
    description:
      "Discover Ha Long Bay aboard a modern vessel with stops at iconic caves, kayaking adventures, beach time at Titov Island, and a generous buffet lunch while cruising past towering limestone karsts.",
    itinerary: [
      {
        dayTitle: "Day 1 — Ha Long Bay Cruise",
        activities: [
          {
            time: "08:00–08:30",
            activity:
              "Pick up at hotels in Ha Noi Old Quarter. Depart via expressway (about 3 hours) with a short break.",
          },
          {
            time: "11:30–12:00",
            activity: "Arrive at the harbor. Welcome drink and start day trip.",
          },
          {
            time: "12:00",
            activity: "Buffet lunch on board while cruising past limestone karsts.",
          },
          { time: "14:00", activity: "Kayaking at Luon Cave — explore hidden lagoons." },
          { time: "15:00", activity: "Sung Sot (Surprise) Cave — guided exploration." },
          {
            time: "16:00",
            activity: "Titov Island — swimming, beach, and panoramic summit views.",
          },
          { time: "17:00", activity: "Sunset tea party on the sundeck." },
          { time: "18:00–18:30", activity: "Disembark and transfer back to Ha Noi." },
          { time: "21:00–21:30", activity: "Drop-off at your hotel." },
        ],
      },
    ],
    cabinTypes: [],
    bookingFeatures: [
      "All-inclusive buffet lunch",
      "Kayaking at Luon Cave",
      "Sung Sot Cave",
      "Titov Island beach & summit",
      "Multiple transfer options",
    ],
    fullDescriptionHtml: [
      "The Sunlight Crystal Cruise offers a modern and comfortable day cruise on Ha Long Bay with all the essential highlights. Enjoy a generous buffet lunch while cruising past iconic karst formations, kayak through hidden caves, and explore the magnificent Sung Sot Cave.",
    ],
  },
  "alina-cruise": {
    name: "Alina Cruise",
    slug: "alina-cruise",
    duration: "1 Day",
    price: 35,
    rating: 4.8,
    reviewCount: 198,
    guests: "Up to 45 guests",
    description:
      "A popular day cruise combining pearl farm visits, cave exploration, kayaking through hidden lagoons, beach relaxation at Titov Island, and a sunset party with panoramic bay views.",
    badge: "Popular",
    itinerary: [
      {
        dayTitle: "Day 1 — Ha Long Bay Cruise",
        activities: [
          {
            time: "07:45–08:45",
            activity:
              "Hotel pick-up in Ha Noi Old Quarter. Transfer by limousine or shuttle bus via the express highway (approx. 2.5 hours).",
          },
          { time: "09:45–10:00", activity: "Short break for breakfast and personal needs." },
          { time: "11:15–11:30", activity: "Visit Pearl Farm Workshop." },
          {
            time: "12:00–12:30",
            activity: "Board cruise at Ha Long Harbor. Welcome drink and briefing.",
          },
          { time: "12:30", activity: "Lunch on board — set-menu buffet while cruising the bay." },
          { time: "14:00", activity: "Kayaking or sampan rowing at Luon Cave's hidden lake." },
          { time: "15:00", activity: "Exploring Sung Sot (Surprise) Cave." },
          {
            time: "16:00",
            activity: "Visit Titov Island — beach swimming and summit trek for panoramic photos.",
          },
          { time: "17:00", activity: "Sunset party on the sundeck with fruits, snacks, and wine." },
          { time: "18:00–18:30", activity: "Disembark and limousine ride back to Ha Noi." },
          { time: "21:00–21:30", activity: "Drop-off at your hotel." },
        ],
      },
    ],
    cabinTypes: [],
    bookingFeatures: [
      "All-inclusive lunch",
      "Kayaking at Luon Cave",
      "Sung Sot Cave exploration",
      "Titov Island",
      "Sunset party on sundeck",
    ],
    fullDescriptionHtml: [
      "The Alina Cruise is one of the most popular day cruises on Ha Long Bay, known for its well-paced itinerary and excellent value. From pearl farm workshops to kayaking through hidden lagoons, every moment is packed with experiences.",
      "The day culminates with a sunset party on the sundeck as the limestone karsts turn gold — an unforgettable way to end your Ha Long Bay adventure.",
    ],
  },
}

const fallbackDefault = fallbackCruises["selina-cruise"]

const bookingFeatureIcons = [Ship, Utensils, MapPin, Anchor]

export async function generateStaticParams() {
  const slugs = await sanityFetch<{ slug: string }[]>({
    query: CRUISE_SLUGS_QUERY,
    tags: ["cruise"],
  })

  const cruiseSlugs = slugs?.length > 0 ? slugs.map((s) => s.slug) : Object.keys(fallbackCruises)

  return routing.locales.flatMap((locale) => cruiseSlugs.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const cruise = await sanityFetch<SanityCruise | null>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["cruise"],
  })

  const path = `/cruises/${slug}`
  const canonical =
    locale === "en"
      ? `https://getgotravel.com.vn${path}`
      : `https://getgotravel.com.vn/${locale}${path}`

  const ogImage =
    isSanityConfigured && cruise?.mainImage
      ? urlFor(cruise.mainImage).width(1200).height(630).url()
      : "/images/og-cruises.jpg"

  const title =
    cruise?.seo?.metaTitle ||
    (cruise
      ? `${cruise.name} — ${cruise.duration} | GetGo Travel`
      : "Ha Long Bay Day Cruise | GetGo Travel")
  const description =
    cruise?.seo?.metaDescription ||
    cruise?.description ||
    "Explore Ha Long Bay with a full-day cruise — kayaking, cave exploration, island beaches, and fresh seafood lunch on board. From $33/guest."

  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages(path),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "GetGo Travel",
      locale,
      type: "website",
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

export default async function CruiseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const t = await getTranslations("cruiseDetail")
  const tc = await getTranslations("common")
  const nt = await getTranslations("nav")

  const sanityCruise = await sanityFetch<SanityCruise | null>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["cruise"],
  })

  const cruise = sanityCruise || fallbackCruises[slug] || null

  if (!cruise) {
    notFound()
  }

  const itinerary = cruise.itinerary?.length ? cruise.itinerary : fallbackDefault.itinerary
  const cabinTypes = cruise.cabinTypes?.length ? cruise.cabinTypes : fallbackDefault.cabinTypes
  const bookingFeatures = cruise.bookingFeatures?.length
    ? cruise.bookingFeatures
    : fallbackDefault.bookingFeatures

  return (
    <main className="py-16 sm:py-24">
      <JsonLdScript
        data={generateTourProductJsonLd(cruise as SanityCruise, locale)}
        scriptKey="tourist-trip"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: nt("home"), href: "/" },
            { label: nt("cruises"), href: "/cruises" },
            { label: cruise.name },
          ]}
          locale={locale}
        />

        {/* Gallery */}
        <FadeIn>
          {(() => {
            const galleryImages: { url: string; alt: string; lqip?: string }[] = []

            if (isSanityConfigured && "mainImage" in cruise && cruise.mainImage) {
              galleryImages.push({
                url: urlFor(cruise.mainImage)
                  .width(1200)
                  .height(800)
                  .auto("format")
                  .quality(85)
                  .url(),
                alt: cruise.name,
                lqip: "lqip" in cruise ? (cruise.lqip as string | undefined) : undefined,
              })
            }

            if (isSanityConfigured && "gallery" in cruise && cruise.gallery) {
              for (const img of cruise.gallery) {
                galleryImages.push({
                  url: urlFor(img).width(1200).height(800).auto("format").quality(85).url(),
                  alt: cruise.name,
                  lqip: "lqip" in img && img.lqip ? (img.lqip as string) : undefined,
                })
              }
            }

            return galleryImages.length > 0 ? (
              <ImageGallery images={galleryImages} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="relative aspect-[16/10] rounded-xl bg-neutral-200 sm:col-span-2 sm:row-span-2">
                  <div className="absolute inset-0 flex items-center justify-center text-neutral-400">
                    <Camera className="mr-2 size-6" />
                    {t("mainCruisePhoto")}
                  </div>
                </div>
                <div className="hidden aspect-[4/3] rounded-xl bg-neutral-200 sm:flex sm:items-center sm:justify-center">
                  <span className="text-sm text-neutral-400">{t("cabinInterior")}</span>
                </div>
                <div className="hidden aspect-[4/3] rounded-xl bg-neutral-200 sm:flex sm:items-center sm:justify-center">
                  <span className="text-sm text-neutral-400">{t("sundeckView")}</span>
                </div>
                <div className="hidden aspect-[4/3] rounded-xl bg-neutral-200 sm:flex sm:items-center sm:justify-center">
                  <span className="text-sm text-neutral-400">{t("diningArea")}</span>
                </div>
                <div className="hidden aspect-[4/3] rounded-xl bg-neutral-200 sm:flex sm:items-center sm:justify-center">
                  <span className="text-sm text-neutral-400">{t("kayakingActivity")}</span>
                </div>
              </div>
            )
          })()}
        </FadeIn>

        {/* Cruise Header */}
        <div className="mt-10 grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              {cruise.badge && <Badge>{cruise.badge}</Badge>}
              <Badge variant="outline">{tc("verified")}</Badge>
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
                {cruise.rating} ({cruise.reviewCount} {tc("reviews")})
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-4" />
                {cruise.guests}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="size-4" />
                {t("haLongBay")}
              </span>
            </div>

            <Separator className="my-8" />

            {/* Description */}
            <div className="prose max-w-none">
              <h2 className="text-xl font-semibold text-neutral-900">{t("aboutThisCruise")}</h2>
              {"fullDescription" in cruise && cruise.fullDescription ? (
                <div className="mt-4">
                  <PortableText value={cruise.fullDescription} />
                </div>
              ) : (
                fallbackDefault.fullDescriptionHtml.map((paragraph, i) => (
                  <p key={i} className="mt-3 leading-relaxed text-neutral-600">
                    {paragraph}
                  </p>
                ))
              )}
            </div>

            <Separator className="my-8" />

            {/* Itinerary */}
            <FadeIn>
              <h2 className="text-xl font-semibold text-neutral-900">{t("itinerary")}</h2>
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
            </FadeIn>

            <Separator className="my-8" />

            {/* Cabin Types */}
            <h2 className="text-xl font-semibold text-neutral-900">{t("cabinTypes")}</h2>
            <Tabs defaultValue={cabinTypes[0]?.slug || "deluxe"} className="mt-4">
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
                            src={urlFor(cabin.image).width(700).height(394).url()}
                            alt={cabin.name}
                            fill
                            className="rounded-lg object-cover"
                            sizes="(max-width: 1024px) 100vw, 66vw"
                            {...("imageLqip" in cabin && cabin.imageLqip
                              ? {
                                  placeholder: "blur" as const,
                                  blurDataURL: cabin.imageLqip as string,
                                }
                              : {})}
                          />
                        </div>
                      ) : (
                        <div className="mb-4 flex aspect-[16/9] items-center justify-center rounded-lg bg-neutral-200 text-sm text-neutral-400">
                          {cabin.name} {tc("photo")}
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
                        {tc("from")} ${cabin.price}{" "}
                        <span className="text-sm font-normal text-neutral-500">
                          {tc("perGuest")}
                        </span>
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          </div>

          {/* Booking Sidebar */}
          <FadeIn direction="up" delay={0.2} className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle className="text-2xl">
                  {tc("from")} ${cruise.price}
                  <span className="text-sm font-normal text-neutral-500"> {tc("perGuest")}</span>
                </CardTitle>
                <CardDescription>{t("allInclusive")}</CardDescription>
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
                  <Link href="/contact">{t("inquireNow")}</Link>
                </Button>
                <p className="text-center text-xs text-neutral-500">{t("noPaymentRequired")}</p>
              </CardContent>
            </Card>
          </FadeIn>
        </div>
      </div>
    </main>
  )
}
