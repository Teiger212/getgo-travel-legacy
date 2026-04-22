import { Check, Clock, Globe, MapPin, Star, Users } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { ImageGallery } from "@/components/shared/image-gallery"
import { InclusionsExclusions } from "@/components/shared/inclusions-exclusions"
import { InquirySidebar } from "@/components/shared/inquiry-sidebar"
import { PortableText } from "@/components/shared/portable-text"
import { ProductCardBadgeLabel } from "@/components/shared/product-card-badge-label"
import { ProductDetailHeader } from "@/components/shared/product-detail-header"
import { RelatedGuidesSection } from "@/components/shared/related-guides-section"
import { RelatedProducts } from "@/components/shared/related-products"
import { StickyMobileCTA } from "@/components/shared/sticky-mobile-cta"
import { DetailSaveCta } from "@/components/shortlist/detail-save-cta"
import { TourItinerary } from "@/components/tour/tour-itinerary"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { getBrand } from "@/lib/brand"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { formatDuration } from "@/lib/format-duration"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { buildGalleryImages } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateTouristTripJsonLd } from "@/lib/structured-data"

import { isSanityConfigured } from "@/sanity/lib/client"
import { getCachedTour, getCachedTourMeta, sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { TOUR_SLUGS_QUERY } from "@/sanity/lib/queries"

export const revalidate = 14400 // 4 hours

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
      siteName: (await getBrand()).name,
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

  const [t, nt, tc, tb, tr, tdurationFormat, tour] = await Promise.all([
    getTranslations("tours"),
    getTranslations("nav"),
    getTranslations("common"),
    getTranslations("booking"),
    getTranslations("tourRegions"),
    getTranslations("durationFormat"),
    getCachedTour(slug, locale),
  ])

  if (!tour) notFound()

  const primaryRegion = tour.regions?.[0] ?? null

  const mainImageUrl =
    isSanityConfigured && tour.mainImage
      ? urlFor(tour.mainImage).width(1200).height(600).auto("format").quality(85).url()
      : "/images/tour-placeholder.jpg"
  const mainImageLqip = tour.lqip

  const galleryImages = buildGalleryImages(tour)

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
            ...(primaryRegion
              ? [
                  {
                    label: tr(`${primaryRegion}.heading` as Parameters<typeof tr>[0]),
                    href: `/tours/region/${primaryRegion}`,
                  },
                ]
              : []),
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
        <ProductDetailHeader
          wrapInFadeIn
          title={tour.name}
          meta={[
            {
              icon: Clock,
              label: formatDuration(tour.durationDays, tour.durationNights, tdurationFormat),
            },
            ...(tour.groupSize ? [{ icon: Users, label: tour.groupSize }] : []),
            ...(tour.regions?.length
              ? [{ icon: MapPin, label: tour.regions.map((r) => t(`region_${r}`)).join(", ") }]
              : []),
            ...(tour.countries?.length ? [{ icon: Globe, label: tour.countries.join(", ") }] : []),
            ...(tour.rating != null && tour.reviewCount != null && tour.reviewCount > 0
              ? [
                  {
                    icon: Star,
                    label: `${tour.rating} (${tour.reviewCount} ${tc("reviews")})`,
                    iconClassName: "fill-golden-hour text-golden-hour",
                  },
                ]
              : []),
          ]}
          bestFor={tour.bestFor?.map((tag) => ({ key: tag, label: tc(`bestFor_${tag}`) }))}
        />

        {/* Content + Sidebar Grid */}
        <div className="mt-12 grid gap-12 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <div className="mt-6">
              <DetailSaveCta id={tour._id} slug={tour.slug} productType="tour" name={tour.name} />
            </div>

            <Separator className="my-8" />

            {/* Description */}
            {(tour.description || tour.fullDescription) && (
              <div className="prose max-w-none">
                {tour.description && (
                  <p className="text-lg leading-relaxed text-foreground">{tour.description}</p>
                )}
                {tour.fullDescription && (
                  <div className="mt-4">
                    <PortableText value={tour.fullDescription} />
                  </div>
                )}
              </div>
            )}

            {(tour.description || tour.fullDescription) && <Separator className="my-8" />}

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

            {tour.highlights && tour.highlights.length > 0 && <Separator className="my-8" />}

            {/* Itinerary */}
            <TourItinerary
              itinerary={tour.itinerary ?? []}
              heading={t("itinerary")}
              dayLabel={t("day")}
            />

            {/* Includes / Excludes */}
            {tour.includes?.length || tour.excludes?.length ? (
              <>
                <FadeIn direction="up">
                  <InclusionsExclusions
                    includes={tour.includes ?? undefined}
                    excludes={tour.excludes ?? undefined}
                    includesLabel={t("whatsIncluded")}
                    excludesLabel={t("whatsNotIncluded")}
                  />
                </FadeIn>
                <Separator className="my-8" />
              </>
            ) : null}
          </div>

          {/* Sidebar CTA */}
          <InquirySidebar
            price={tour.price ?? 0}
            pricePrefix={tc("from")}
            priceNote={tour.priceNote || t("perPerson")}
            ctaLabel={t("inquireNow")}
            ctaHref={`/contact?product=${encodeURIComponent(tour.name)}&type=tour`}
            inquiryType="tour"
            product={tour.name}
            footnote={t("noPaymentRequired")}
            showDatePicker
            showGuestPicker
            datePickerLabels={{
              checkInDate: tb("checkInDate"),
              selectDate: tb("selectDate"),
            }}
            guestPickerLabels={{
              guests: tb("guests"),
              decrease: tb("decreaseGuests"),
              increase: tb("increaseGuests"),
            }}
          />
        </div>

        <Suspense fallback={null}>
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

        <RelatedGuidesSection relatedGuides={tour.relatedGuides} />
      </div>

      <StickyMobileCTA
        price={tour.price ?? 0}
        pricePrefix={tc("from")}
        priceNote={tour.priceNote || t("perPerson")}
        ctaLabel={tc("inquireNow")}
        ctaHref={`/contact?product=${tour.slug}&type=tour`}
        inquiryType="tour"
        product={tour.slug}
        showPickers
        pickerLabels={{
          checkInDate: tb("checkInDate"),
          selectDate: tb("selectDate"),
          guests: tb("guests"),
          decrease: tb("decreaseGuests"),
          increase: tb("increaseGuests"),
          continueLabel: tb("continueToInquiry"),
        }}
      />
    </main>
  )
}
