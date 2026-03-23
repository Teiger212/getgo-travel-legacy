import { Anchor, Camera, Clock, MapPin, Ship, Star, Users, Utensils } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { FadeIn } from "@/components/animations"
import { ImageGallery } from "@/components/cruise/image-gallery"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { PortableText } from "@/components/shared/portable-text"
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
import { BASE_URL } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { generateTourProductJsonLd } from "@/lib/structured-data"
import { isSanityConfigured } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { CRUISE_BY_SLUG_QUERY, CRUISE_SLUGS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

const bookingFeatureIcons = [Ship, Utensils, MapPin, Anchor]

export async function generateStaticParams() {
  const slugs = await sanityFetch<{ slug: string }[]>({
    query: CRUISE_SLUGS_QUERY,
    tags: ["cruise"],
  })

  const cruiseSlugs = slugs?.map((s) => s.slug) ?? []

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
  const canonical = locale === "en" ? `${BASE_URL}${path}` : `${BASE_URL}/${locale}${path}`

  const ogImage =
    isSanityConfigured && cruise?.mainImage
      ? urlFor(cruise.mainImage).width(1200).height(630).url()
      : `${BASE_URL}/images/og-cruises.jpg`

  if (!cruise) {
    return {
      title: "Ha Long Bay Day Cruise",
      robots: { index: false, follow: false },
    }
  }

  const title = cruise.seo?.metaTitle || `${cruise.name} — ${cruise.duration}`
  const description =
    cruise.seo?.metaDescription ||
    cruise.description ||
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

  if (!sanityCruise) {
    notFound()
  }

  const cruise = sanityCruise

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
              {cruise.fullDescription ? (
                <div className="mt-4">
                  <PortableText value={cruise.fullDescription} />
                </div>
              ) : (
                <p className="mt-3 leading-relaxed text-neutral-600">{cruise.description}</p>
              )}
            </div>

            <Separator className="my-8" />

            {/* Itinerary */}
            {cruise.itinerary && cruise.itinerary.length > 0 && (
              <FadeIn>
                <h2 className="text-xl font-semibold text-neutral-900">{t("itinerary")}</h2>
                <Accordion type="single" collapsible className="mt-4">
                  {cruise.itinerary.map((day, dayIndex) => (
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
            )}

            <Separator className="my-8" />

            {/* Cabin Types */}
            {cruise.cabinTypes && cruise.cabinTypes.length > 0 && (
              <>
                <h2 className="text-xl font-semibold text-neutral-900">{t("cabinTypes")}</h2>
                <Tabs defaultValue={cruise.cabinTypes[0]?.slug || "deluxe"} className="mt-4">
                  <TabsList>
                    {cruise.cabinTypes.map((cabin) => (
                      <TabsTrigger key={cabin.slug} value={cabin.slug}>
                        {cabin.name}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {cruise.cabinTypes.map((cabin) => (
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
              </>
            )}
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
                {cruise.bookingFeatures && cruise.bookingFeatures.length > 0 && (
                  <div className="space-y-2 text-sm">
                    {cruise.bookingFeatures.map((feature, i) => {
                      const Icon = bookingFeatureIcons[i] || Anchor
                      return (
                        <div key={i} className="flex items-center gap-2">
                          <Icon className="size-4 text-neutral-500" />
                          <span>{feature}</span>
                        </div>
                      )
                    })}
                  </div>
                )}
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
