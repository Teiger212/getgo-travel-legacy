import { Check, Clock, Globe, Hotel, MapPin, Star, Users, Utensils, X } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { FadeIn, StaggerChildren, StaggerItem } from "@/components/animations"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { InquirySidebar } from "@/components/shared/inquiry-sidebar"
import { RelatedProducts } from "@/components/shared/related-products"
import { StickyMobileCTA } from "@/components/shared/sticky-mobile-cta"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { locales } from "@/i18n/config"
import { BASE_URL } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { generateTourJsonLd } from "@/lib/structured-data"
import { isSanityConfigured } from "@/sanity/lib/client"
import { getCachedTour, sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { TOUR_SLUGS_QUERY } from "@/sanity/lib/queries"
import type { SanityTour } from "@/sanity/types"

export async function generateStaticParams() {
  const slugs = await sanityFetch<{ slug: string }[]>({
    query: TOUR_SLUGS_QUERY,
    params: { language: "en" },
    tags: ["tour"],
  })

  const uniqueSlugs = [...new Set((slugs ?? []).map((s) => s.slug))]
  return locales.flatMap((locale) => uniqueSlugs.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const tour = await getCachedTour(slug, locale)
  if (!tour) return { title: "Tour Not Found", robots: { index: false, follow: false } }

  const title = tour.seo?.metaTitle || tour.name
  const description = tour.seo?.metaDescription || tour.description
  const canonical =
    locale === "en" ? `${BASE_URL}/tours/${slug}` : `${BASE_URL}/${locale}/tours/${slug}`

  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages(`/tours/${slug}`),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "GetGo Travel",
      locale,
      type: "website",
      ...(tour.mainImage && isSanityConfigured
        ? {
            images: [
              {
                url: urlFor(tour.mainImage).width(1200).height(630).auto("format").url(),
                width: 1200,
                height: 630,
                alt: tour.name,
              },
            ],
          }
        : {}),
    },
  }
}

export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const t = await getTranslations("tours")
  const nt = await getTranslations("nav")
  const tc = await getTranslations("common")

  const tour = await getCachedTour(slug, locale)

  if (!tour) notFound()

  const mainImageUrl =
    isSanityConfigured && tour.mainImage
      ? urlFor(tour.mainImage).width(1200).height(600).auto("format").quality(85).url()
      : "/images/tour-placeholder.jpg"
  const mainImageLqip = tour.lqip

  return (
    <main className="py-16 pb-20 sm:py-24 lg:pb-0">
      <JsonLdScript data={generateTourJsonLd(tour, locale)} scriptKey="tourist-trip-tour" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: nt("home"), href: "/" },
            { label: nt("tours"), href: "/tours" },
            { label: tour.name },
          ]}
          locale={locale}
        />

        {/* Hero Image */}
        <FadeIn direction="up">
          <div className="relative mt-4 aspect-[21/9] overflow-hidden rounded-xl bg-neutral-200">
            <Image
              src={mainImageUrl}
              alt={tour.name}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 1280px) 100vw, 1280px"
              {...(mainImageLqip
                ? { placeholder: "blur" as const, blurDataURL: mainImageLqip }
                : {})}
            />
            {tour.badge && (
              <Badge className="absolute left-4 top-4 bg-primary text-primary-foreground">
                {tour.badge}
              </Badge>
            )}
          </div>
        </FadeIn>

        {/* Hero sentinel — StickyMobileCTA observes this to show/hide */}
        <div id="hero-sentinel" />

        {/* Title + Info Bar */}
        <FadeIn direction="up" delay={0.1} className="mt-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {tour.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Clock className="size-4" />
              {tour.duration}
            </span>
            {tour.groupSize && (
              <span className="flex items-center gap-1.5">
                <Users className="size-4" />
                {tour.groupSize}
              </span>
            )}
            {tour.destinations?.length > 0 && (
              <span className="flex items-center gap-1.5">
                <MapPin className="size-4" />
                {tour.destinations.join(", ")}
              </span>
            )}
            {tour.countries && tour.countries.length > 0 && (
              <span className="flex items-center gap-1.5">
                <Globe className="size-4" />
                {tour.countries.join(", ")}
              </span>
            )}
            {tour.rating != null && tour.reviewCount != null && tour.reviewCount > 0 && (
              <span className="flex items-center gap-1.5">
                <Star className="size-4 fill-golden-hour text-golden-hour" />
                {tour.rating} ({tour.reviewCount} {tc("reviews")})
              </span>
            )}
          </div>
        </FadeIn>

        <div className="mt-12 grid gap-12 lg:grid-cols-3">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-12">
            {/* Description */}
            {tour.description && (
              <FadeIn direction="up">
                <p className="text-lg leading-relaxed text-foreground">{tour.description}</p>
              </FadeIn>
            )}

            {/* Highlights */}
            {tour.highlights && tour.highlights.length > 0 && (
              <FadeIn direction="up">
                <h2 className="text-xl font-semibold text-foreground">{t("tourHighlights")}</h2>
                <StaggerChildren className="mt-4 grid gap-3 sm:grid-cols-2">
                  {tour.highlights.map((highlight, i) => (
                    <StaggerItem key={i}>
                      <div className="flex items-start gap-3">
                        <Check className="mt-0.5 size-5 shrink-0 text-primary" />
                        <span className="text-foreground">{highlight}</span>
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerChildren>
              </FadeIn>
            )}

            {/* Itinerary */}
            {tour.itinerary && tour.itinerary.length > 0 && (
              <FadeIn direction="up">
                <h2 className="text-xl font-semibold text-foreground">{t("itinerary")}</h2>
                <Accordion
                  type="single"
                  collapsible
                  className="mt-4"
                  defaultValue={
                    tour.itinerary.length === 1 ? `day-${tour.itinerary[0].dayNumber}` : undefined
                  }
                >
                  {tour.itinerary.map((day) => (
                    <AccordionItem key={day.dayNumber} value={`day-${day.dayNumber}`}>
                      <AccordionTrigger className="text-left">
                        <span className="flex items-center gap-3">
                          <Badge variant="outline" className="shrink-0">
                            {t("day")} {day.dayNumber}
                          </Badge>
                          <span className="font-medium">{day.title}</span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent>
                        {day.description && (
                          <p className="mb-4 text-muted-foreground">{day.description}</p>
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
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </FadeIn>
            )}

            {/* Includes / Excludes */}
            {((tour.includes && tour.includes.length > 0) ||
              (tour.excludes && tour.excludes.length > 0)) && (
              <FadeIn direction="up">
                <div className="grid gap-8 sm:grid-cols-2">
                  {tour.includes && tour.includes.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">
                        {t("whatsIncluded")}
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {tour.includes.map((item, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                            <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {tour.excludes && tour.excludes.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">
                        {t("whatsNotIncluded")}
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {tour.excludes.map((item, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                            <X className="mt-0.5 size-4 shrink-0 text-red-500" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </FadeIn>
            )}
          </div>

          {/* Sidebar CTA */}
          <InquirySidebar
            price={tour.price}
            pricePrefix={tc("from")}
            priceNote={tour.priceNote || t("perPerson")}
            ctaLabel={t("inquireNow")}
            ctaHref="/contact"
            footnote={t("noPaymentRequired")}
          />
        </div>

        <RelatedProducts
          type="tour"
          currentSlug={slug}
          region={tour.region}
          locale={locale}
          heading={tc("youMightAlsoLike")}
          fromLabel={tc("from")}
          perGuestLabel={tc("perGuest")}
        />
      </div>

      <StickyMobileCTA
        price={tour.price}
        pricePrefix={tc("from")}
        priceNote={tour.priceNote || t("perPerson")}
        ctaLabel={tc("inquireNow")}
        ctaHref={`/contact?product=${tour.slug}&type=tour`}
      />
    </main>
  )
}
