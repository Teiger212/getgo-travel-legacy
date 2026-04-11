import { Camera, Clock, MapPin, Star, Users } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { BookingStub } from "@/components/cruise/booking-stub"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { BestForBadge } from "@/components/shared/best-for-badge"
import { ImageGallery } from "@/components/shared/image-gallery"
import { InclusionsExclusions } from "@/components/shared/inclusions-exclusions"
import { PortableText } from "@/components/shared/portable-text"
import { PriceDisplay } from "@/components/shared/price-display"
import { ProductCardBadgeLabel } from "@/components/shared/product-card-badge-label"
import { RelatedProducts } from "@/components/shared/related-products"
import { StickyMobileCTA } from "@/components/shared/sticky-mobile-cta"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getBrandName } from "@/lib/brand"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { formatDuration } from "@/lib/format-duration"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { buildJsonLdGraph, generateTouristTripJsonLd } from "@/lib/structured-data"
import { getLqip } from "@/lib/utils"
import { isSanityConfigured } from "@/sanity/lib/client"
import { getCachedCruise, getCachedCruiseMeta, sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { CRUISE_SLUGS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

export async function generateStaticParams() {
  const slugs = await sanityFetch<{ slug: string }[]>({
    query: CRUISE_SLUGS_QUERY,
    tags: ["cruise"],
  })

  const cruiseSlugs = slugs?.map((s) => s.slug) ?? []

  // Pre-render English only at build time; other locales build on-demand via ISR
  return cruiseSlugs.map((slug) => ({ locale: "en", slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const cruise = await getCachedCruiseMeta(slug, locale)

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

  const tdurationFormat = await getTranslations({ locale, namespace: "durationFormat" })
  const durationLabel = formatDuration(cruise.durationDays, cruise.durationNights, tdurationFormat)
  const title = cruise.seo?.metaTitle || `${cruise.name} — ${durationLabel}`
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
      siteName: await getBrandName(),
      locale: LOCALE_TO_BCP47[locale] ?? locale,
      type: "article",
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

  const [t, tc, tb, nt, tdurationFormat, sanityCruise] = await Promise.all([
    getTranslations("cruiseDetail"),
    getTranslations("common"),
    getTranslations("booking"),
    getTranslations("nav"),
    getTranslations("durationFormat"),
    getCachedCruise(slug, locale),
  ])

  if (!sanityCruise) {
    notFound()
  }

  const cruise = sanityCruise

  return (
    <main className="py-16 pb-20 sm:py-24 lg:pb-24">
      <JsonLdScript
        data={buildJsonLdGraph(generateTouristTripJsonLd(cruise as SanityCruise, locale, "cruise"))}
        scriptKey="graph"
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
                alt: cruise.mainImage?.alt || cruise.name,
                lqip: getLqip(cruise),
              })
            }

            if (isSanityConfigured && "gallery" in cruise && cruise.gallery) {
              for (const img of cruise.gallery) {
                galleryImages.push({
                  url: urlFor(img).width(1200).height(800).auto("format").quality(85).url(),
                  alt: img.alt || cruise.name,
                  lqip: getLqip(img),
                })
              }
            }

            return galleryImages.length > 0 ? (
              <ImageGallery
                images={galleryImages}
                labels={{
                  morePhotos: tc("morePhotos", { count: "{count}" }),
                  viewAllPhotos: tc("viewAllPhotos", { count: "{count}" }),
                  viewFullGallery: tc("viewFullGallery"),
                  closeGallery: tc("closeGallery"),
                  previousImage: tc("previousImage"),
                  nextImage: tc("nextImage"),
                  goToImage: tc("goToImage", { number: "{number}" }),
                }}
              />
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

        {/* Hero sentinel — StickyMobileCTA observes this to show/hide */}
        <div id="hero-sentinel" />

        {/* Cruise Header */}
        <div className="mt-12 grid gap-12 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              {cruise.badge && (
                <Badge>
                  <ProductCardBadgeLabel badge={cruise.badge} />
                </Badge>
              )}
              <Badge variant="outline">{tc("verified")}</Badge>
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {cruise.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="size-4" />
                {formatDuration(cruise.durationDays, cruise.durationNights, tdurationFormat)}
              </span>
              {cruise.rating != null && cruise.reviewCount != null && cruise.reviewCount > 0 && (
                <span className="flex items-center gap-1">
                  <Star className="size-4 fill-golden-hour text-golden-hour" />
                  {cruise.rating} ({cruise.reviewCount} {tc("reviews")})
                </span>
              )}
              {cruise.groupSize && (
                <span className="flex items-center gap-1">
                  <Users className="size-4" />
                  {cruise.groupSize}
                </span>
              )}
              <span className="flex items-center gap-1">
                <MapPin className="size-4" />
                {t("haLongBay")}
              </span>
            </div>

            {cruise.bestFor && cruise.bestFor.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {cruise.bestFor.map((tag, ti) => (
                  <BestForBadge key={`${tag}-${ti}`} label={tc(`bestFor_${tag}`)} />
                ))}
              </div>
            )}

            <Separator className="my-8" />

            {/* Description */}
            <div className="prose max-w-none">
              <h2 className="text-xl font-semibold text-foreground">{t("aboutThisCruise")}</h2>
              {cruise.fullDescription ? (
                <div className="mt-4">
                  <PortableText value={cruise.fullDescription} />
                </div>
              ) : (
                <p className="mt-3 leading-relaxed text-muted-foreground">{cruise.description}</p>
              )}
            </div>

            <Separator className="my-8" />

            {/* Itinerary */}
            {cruise.itinerary && cruise.itinerary.length > 0 && (
              <FadeIn>
                <h2 className="text-xl font-semibold text-foreground">{t("itinerary")}</h2>
                <Accordion
                  type="single"
                  collapsible
                  className="mt-4"
                  defaultValue={cruise.itinerary.length === 1 ? "day-1" : undefined}
                >
                  {cruise.itinerary.map((day, dayIndex) => (
                    <AccordionItem key={dayIndex} value={`day-${dayIndex + 1}`}>
                      <AccordionTrigger className="text-base font-medium">
                        {day.title}
                      </AccordionTrigger>
                      <AccordionContent>
                        <ul className="space-y-3 text-muted-foreground">
                          {(day.activities ?? []).map((activity, actIndex) => (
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

            {/* Inclusions / Exclusions — per D-02 */}
            {cruise.includes?.length || cruise.excludes?.length ? (
              <>
                <FadeIn direction="up">
                  <InclusionsExclusions
                    includes={cruise.includes ?? undefined}
                    excludes={cruise.excludes ?? undefined}
                    includesLabel={t("whatsIncluded")}
                    excludesLabel={t("whatsNotIncluded")}
                  />
                </FadeIn>
                <Separator className="my-8" />
              </>
            ) : null}

            {/* Cabin Types */}
            {cruise.cabinTypes && cruise.cabinTypes.length > 0 && (
              <>
                <h2 id="cabin-types-heading" className="text-xl font-semibold text-foreground">
                  {t("cabinTypes")}
                </h2>
                <Tabs
                  defaultValue={cruise.cabinTypes[0]?.slug?.current || "deluxe"}
                  className="mt-4"
                  aria-labelledby="cabin-types-heading"
                >
                  <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    <TabsList>
                      {cruise.cabinTypes.map((cabin, i) => (
                        <TabsTrigger
                          key={`${cabin.slug?.current ?? i}-${i}`}
                          value={cabin.slug?.current ?? `cabin-${i}`}
                          className="min-h-11"
                        >
                          {cabin.name}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </div>
                  {cruise.cabinTypes.map((cabin, i) => (
                    <TabsContent
                      key={`${cabin.slug?.current ?? i}-${i}`}
                      value={cabin.slug?.current ?? `cabin-${i}`}
                    >
                      <Card className="mt-4">
                        <CardHeader>
                          <CardTitle>{cabin.name}</CardTitle>
                          <CardDescription>
                            {cabin.size
                              ? `${cabin.size} with ${cabin.subtitle ?? "private balcony"}`
                              : (cabin.subtitle ?? "")}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          {"image" in cabin && cabin.image ? (
                            <div className="relative mb-4 aspect-video rounded-lg bg-neutral-200">
                              <Image
                                src={urlFor(cabin.image).width(700).height(394).url()}
                                alt={cabin.name ?? ""}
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
                            <div className="mb-4 flex aspect-video items-center justify-center rounded-lg bg-neutral-200 text-sm text-neutral-400">
                              {cabin.name} {tc("photo")}
                            </div>
                          )}
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            {cabin.description}
                          </p>
                          {cabin.amenities && cabin.amenities.length > 0 && (
                            <ul className="mt-3 flex flex-wrap gap-2">
                              {cabin.amenities.map((amenity, ai) => (
                                <li key={`${amenity}-${ai}`}>
                                  <Badge variant="outline" className="text-xs">
                                    {amenity}
                                  </Badge>
                                </li>
                              ))}
                            </ul>
                          )}
                          <PriceDisplay
                            price={cabin.price ?? 0}
                            prefix={tc("from")}
                            suffix={tc("perGuest")}
                            size="sm"
                            className="mt-4"
                          />
                        </CardContent>
                      </Card>
                    </TabsContent>
                  ))}
                </Tabs>
              </>
            )}
          </div>

          {/* Booking Sidebar */}
          <Suspense
            fallback={
              <div className="space-y-4 rounded-xl border p-6">
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            }
          >
            <BookingStub
              cruiseName={cruise.name}
              cruiseSlug={cruise.slug}
              price={cruise.price ?? 0}
              cabinTypes={(cruise.cabinTypes ?? []).map((c) => ({
                name: c.name ?? "",
                slug: c.slug?.current ?? "",
                size: c.size,
                price: c.price ?? 0,
              }))}
              labels={{
                from: tc("from"),
                perGuest: tc("perGuest"),
                bookNow: tb("bookNow"),
                noPaymentNote: tb("noPaymentNote"),
                selectDate: tb("selectDate"),
                checkInDate: tb("checkInDate"),
                guests: tb("guests"),
                cabinType: tb("cabinType"),
                decreaseGuests: tb("decreaseGuests"),
                increaseGuests: tb("increaseGuests"),
              }}
            />
          </Suspense>
        </div>

        <Suspense
          fallback={
            <div className="space-y-4">
              <Skeleton className="h-8 w-48" />
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-video w-full rounded-lg" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            </div>
          }
        >
          <RelatedProducts
            type="cruise"
            currentSlug={slug}
            locale={locale}
            heading={tc("youMightAlsoLike")}
            fromLabel={tc("from")}
            perGuestLabel={tc("perGuest")}
          />
        </Suspense>
      </div>

      <StickyMobileCTA
        price={cruise.price ?? 0}
        pricePrefix={tc("from")}
        priceNote={tc("perGuest")}
        ctaLabel={tc("inquireNow")}
        ctaHref={`/contact?product=${cruise.slug}&type=cruise`}
      />
    </main>
  )
}
