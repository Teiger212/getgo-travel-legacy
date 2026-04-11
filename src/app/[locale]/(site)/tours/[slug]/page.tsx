import { Check, Clock, Globe, Hotel, MapPin, Star, Users, Utensils } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { BestForBadge } from "@/components/shared/best-for-badge"
import { ImageGallery } from "@/components/shared/image-gallery"
import { InclusionsExclusions } from "@/components/shared/inclusions-exclusions"
import { InquirySidebar } from "@/components/shared/inquiry-sidebar"
import { PortableText } from "@/components/shared/portable-text"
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
import { Skeleton } from "@/components/ui/skeleton"
import { getBrandName } from "@/lib/brand"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { formatDuration } from "@/lib/format-duration"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { buildJsonLdGraph, generateTouristTripJsonLd } from "@/lib/structured-data"
import { getLqip } from "@/lib/utils"
import { isSanityConfigured } from "@/sanity/lib/client"
import { getCachedTour, getCachedTourMeta, sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { TOUR_SLUGS_QUERY } from "@/sanity/lib/queries"

export async function generateStaticParams() {
  const slugs = await sanityFetch<{ slug: string }[]>({
    query: TOUR_SLUGS_QUERY,
    params: { language: "en" },
    tags: ["tour"],
  })

  const uniqueSlugs = [...new Set((slugs ?? []).map((s) => s.slug))]
  // Pre-render English only at build time; other locales build on-demand via ISR
  return uniqueSlugs.map((slug) => ({ locale: "en", slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const tour = await getCachedTourMeta(slug, locale)
  if (!tour) return { title: "Tour Not Found", robots: { index: false, follow: false } }

  const title = tour.seo?.metaTitle || tour.name
  const description = tour.seo?.metaDescription || tour.description
  const canonical =
    locale === "en" ? `${BASE_URL}/tours/${slug}` : `${BASE_URL}/${locale}/tours/${slug}`

  const ogImage =
    isSanityConfigured && tour.mainImage
      ? urlFor(tour.mainImage).width(1200).height(630).auto("format").url()
      : `${BASE_URL}/images/og-tours.jpg`

  return {
    title,
    description: description ?? undefined,
    alternates: {
      languages: getAlternateLanguages(`/tours/${slug}`),
      canonical,
    },
    openGraph: {
      title,
      description: description ?? undefined,
      url: canonical,
      siteName: await getBrandName(),
      locale: LOCALE_TO_BCP47[locale] ?? locale,
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630, alt: tour.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: description ?? undefined,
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

  const [t, nt, tc, tdurationFormat, tour] = await Promise.all([
    getTranslations("tours"),
    getTranslations("nav"),
    getTranslations("common"),
    getTranslations("durationFormat"),
    getCachedTour(slug, locale),
  ])

  if (!tour) notFound()

  const mainImageUrl =
    isSanityConfigured && tour.mainImage
      ? urlFor(tour.mainImage).width(1200).height(600).auto("format").quality(85).url()
      : "/images/tour-placeholder.jpg"
  const mainImageLqip = tour.lqip

  // Build gallery: mainImage first, then gallery entries
  const galleryImages: { url: string; alt: string; lqip?: string }[] = []
  if (isSanityConfigured && tour.mainImage) {
    galleryImages.push({
      url: urlFor(tour.mainImage).width(1200).height(800).auto("format").quality(85).url(),
      alt: tour.mainImage?.alt || tour.name,
      lqip: getLqip(tour),
    })
  }
  if (isSanityConfigured && tour.gallery) {
    for (const img of tour.gallery) {
      galleryImages.push({
        url: urlFor(img).width(1200).height(800).auto("format").quality(85).url(),
        alt: img.alt || tour.name,
        lqip: getLqip(img),
      })
    }
  }

  return (
    <main className="py-16 pb-20 sm:py-24 lg:pb-24">
      <JsonLdScript
        data={buildJsonLdGraph(generateTouristTripJsonLd(tour, locale, "tour"))}
        scriptKey="graph"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: nt("home"), href: "/" },
            { label: nt("tours"), href: "/tours" },
            { label: tour.name },
          ]}
          locale={locale}
        />

        {/* Hero Image / Gallery */}
        <FadeIn direction="up">
          {tour.gallery && tour.gallery.length > 0 ? (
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
            <div className="relative mt-4 aspect-[21/9] overflow-hidden rounded-xl bg-neutral-200">
              <Image
                src={mainImageUrl}
                alt={tour.mainImage?.alt || tour.name}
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
                  <ProductCardBadgeLabel badge={tour.badge} />
                </Badge>
              )}
            </div>
          )}
        </FadeIn>

        {/* Hero sentinel — StickyMobileCTA observes this to show/hide */}
        <div id="hero-sentinel" />

        {/* Title + Info Bar */}
        <FadeIn direction="up" delay={0.1} className="mt-8">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {tour.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Clock className="size-4" />
              {formatDuration(tour.durationDays, tour.durationNights, tdurationFormat)}
            </span>
            {tour.groupSize && (
              <span className="flex items-center gap-1.5">
                <Users className="size-4" />
                {tour.groupSize}
              </span>
            )}
            {tour.regions && tour.regions.length > 0 && (
              <span className="flex items-center gap-1.5">
                <MapPin className="size-4" />
                {tour.regions.map((r) => t(`region_${r}`)).join(", ")}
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

          {tour.bestFor && tour.bestFor.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {tour.bestFor.map((tag) => (
                <BestForBadge key={tag} label={tc(`bestFor_${tag}`)} />
              ))}
            </div>
          )}
        </FadeIn>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          {/* Main content */}
          <div className="space-y-12">
            {/* Description */}
            {tour.description && (
              <FadeIn direction="up">
                <p className="text-lg leading-relaxed text-foreground">{tour.description}</p>
              </FadeIn>
            )}

            {/* Full Description */}
            {tour.fullDescription && (
              <FadeIn direction="up">
                <div className="prose prose-neutral max-w-none">
                  <PortableText value={tour.fullDescription} />
                </div>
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
            <FadeIn direction="up">
              <InclusionsExclusions
                includes={tour.includes ?? undefined}
                excludes={tour.excludes ?? undefined}
                includesLabel={t("whatsIncluded")}
                excludesLabel={t("whatsNotIncluded")}
              />
            </FadeIn>
          </div>

          {/* Sidebar CTA */}
          <InquirySidebar
            price={tour.price ?? 0}
            pricePrefix={tc("from")}
            priceNote={tour.priceNote || t("perPerson")}
            ctaLabel={t("inquireNow")}
            ctaHref="/contact"
            footnote={t("noPaymentRequired")}
          />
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
            type="tour"
            currentSlug={slug}
            regions={tour.regions ?? undefined}
            locale={locale}
            heading={tc("youMightAlsoLike")}
            fromLabel={tc("from")}
            perGuestLabel={tc("perGuest")}
          />
        </Suspense>
      </div>

      <StickyMobileCTA
        price={tour.price ?? 0}
        pricePrefix={tc("from")}
        priceNote={tour.priceNote || t("perPerson")}
        ctaLabel={tc("inquireNow")}
        ctaHref={`/contact?product=${tour.slug}&type=tour`}
      />
    </main>
  )
}
