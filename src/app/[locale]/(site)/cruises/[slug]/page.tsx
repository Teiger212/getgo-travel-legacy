import { Camera, Clock, MapPin, Star, Users } from "lucide-react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { CabinTypesCarousel } from "@/components/cruise/cabin-types-carousel"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { ImageGallery } from "@/components/shared/image-gallery"
import { InclusionsExclusions } from "@/components/shared/inclusions-exclusions"
import { InquirySidebar } from "@/components/shared/inquiry-sidebar"
import { PortableText } from "@/components/shared/portable-text"
import { ProductCardBadgeLabel } from "@/components/shared/product-card-badge-label"
import { ProductDetailHeader } from "@/components/shared/product-detail-header"
import { ProductItinerary } from "@/components/shared/product-itinerary"
import { RelatedGuidesSection } from "@/components/shared/related-guides-section"
import { RelatedProducts } from "@/components/shared/related-products"
import { StickyMobileCTA } from "@/components/shared/sticky-mobile-cta"
import { DetailSaveCta } from "@/components/shortlist/detail-save-cta"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { BASE_URL, BRAND_NAME, toBcp47 } from "@/lib/constants"
import { getCruiseAreaBySanityValue } from "@/lib/cruise-areas"
import { formatDuration } from "@/lib/format-duration"
import { buildCanonicalUrl, getAlternateLanguages } from "@/lib/i18n-metadata"
import { buildGalleryImages } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateTouristTripJsonLd } from "@/lib/structured-data"
import { getCachedCruise, getCachedCruiseMeta, sanityFetch } from "@/sanity/lib/fetch"
import { buildOgImageUrl } from "@/sanity/lib/image"
import { CRUISE_SLUGS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

export const revalidate = 14400 // 4 hours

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
  const canonical = buildCanonicalUrl(path, locale)

  const ogImage = buildOgImageUrl(cruise?.mainImage, `${BASE_URL}/images/og-cruises.jpg`)

  if (!cruise) {
    return {
      title: "Ha Long Bay Day Cruise",
      robots: { index: false, follow: false },
    }
  }

  const tdurationFormat = await getTranslations({ locale, namespace: "durationFormat" })
  const durationLabel = formatDuration(cruise.durationDays, cruise.durationNights, tdurationFormat)
  const title =
    cruise.seo?.metaTitle ?? (durationLabel ? `${cruise.name} — ${durationLabel}` : cruise.name)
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
      siteName: BRAND_NAME,
      locale: toBcp47(locale),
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
  const area = getCruiseAreaBySanityValue(cruise.cruiseArea ?? "")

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
            ...(area
              ? [
                  {
                    label: area.sanityValue,
                    href: `/cruises/area/${area.slug}`,
                  },
                ]
              : []),
            { label: cruise.name },
          ]}
          locale={locale}
        />

        <FadeIn>
          {(() => {
            const galleryImages = buildGalleryImages(cruise)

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

        <div className="mt-12 grid gap-12 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <ProductDetailHeader
              metaGapClass="gap-1"
              title={cruise.name}
              badges={
                <>
                  {cruise.badge && (
                    <Badge>
                      <ProductCardBadgeLabel badge={cruise.badge} />
                    </Badge>
                  )}
                  <Badge variant="outline">{tc("verified")}</Badge>
                </>
              }
              meta={[
                {
                  icon: Clock,
                  label: formatDuration(
                    cruise.durationDays,
                    cruise.durationNights,
                    tdurationFormat,
                  ),
                },
                ...(cruise.rating != null && cruise.reviewCount != null && cruise.reviewCount > 0
                  ? [
                      {
                        icon: Star,
                        label: `${cruise.rating} (${cruise.reviewCount} ${tc("reviews")})`,
                        iconClassName: "fill-golden-hour text-golden-hour",
                      },
                    ]
                  : []),
                ...(cruise.groupSize ? [{ icon: Users, label: cruise.groupSize }] : []),
                { icon: MapPin, label: t("haLongBay") },
              ]}
              bestFor={cruise.bestFor?.map((tag, ti) => ({
                key: `${tag}-${ti}`,
                label: tc(`bestFor_${tag}`),
              }))}
            />

            <div className="mt-6">
              <DetailSaveCta
                id={cruise._id}
                slug={cruise.slug}
                productType="cruise"
                name={cruise.name}
              />
            </div>

            <Separator className="my-12" />

            <div className="prose max-w-none">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                {t("aboutThisCruise")}
              </h2>
              {cruise.fullDescription ? (
                <div className="mt-4">
                  <PortableText value={cruise.fullDescription} />
                </div>
              ) : (
                <p className="mt-3 leading-relaxed text-muted-foreground">{cruise.description}</p>
              )}
            </div>

            <div className="mt-12">
              <ProductItinerary
                itinerary={cruise.itinerary ?? []}
                heading={t("itinerary")}
                dayLabel={t("day")}
              />
            </div>

            {cruise.cabinTypes?.length ? (
              <div className="mt-12">
                <CabinTypesCarousel
                  cabinTypes={cruise.cabinTypes}
                  heading={t("cabinTypes")}
                  fromLabel={tc("from")}
                  perGuestLabel={tc("perGuest")}
                  photoLabel={tc("photo")}
                  carouselLabel={t("cabinCarouselLabel")}
                  previousLabel={t("cabinPreviousLabel")}
                  nextLabel={t("cabinNextLabel")}
                  goToLabels={cruise.cabinTypes.map((_, i) =>
                    t("cabinGoToLabel", { number: i + 1 }),
                  )}
                />
              </div>
            ) : null}

            {cruise.includes?.length || cruise.excludes?.length ? (
              <>
                <Separator className="my-12" />
                <FadeIn direction="up">
                  <InclusionsExclusions
                    includes={cruise.includes ?? undefined}
                    excludes={cruise.excludes ?? undefined}
                    includesLabel={t("whatsIncluded")}
                    excludesLabel={t("whatsNotIncluded")}
                  />
                </FadeIn>
              </>
            ) : null}
          </div>

          <Suspense fallback={null}>
            <InquirySidebar
              price={cruise.price ?? 0}
              pricePrefix={tc("from")}
              priceNote={tc("perGuest")}
              ctaLabel={tc("inquireNow")}
              ctaHref={`/contact?product=${encodeURIComponent(cruise.name)}&type=cruise`}
              inquiryType="cruise"
              product={cruise.name}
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
          </Suspense>
        </div>

        <Suspense fallback={null}>
          <RelatedProducts
            type="cruise"
            currentSlug={slug}
            locale={locale}
            heading={tc("youMightAlsoLike")}
            fromLabel={tc("from")}
            inquireLabel={tc("inquireForPricing")}
            perGuestLabel={tc("perGuest")}
          />
        </Suspense>

        <RelatedGuidesSection relatedGuides={cruise.relatedGuides} />
      </div>

      <StickyMobileCTA
        price={cruise.price ?? 0}
        pricePrefix={tc("from")}
        priceNote={tc("perGuest")}
        ctaLabel={tc("inquireNow")}
        ctaHref={`/contact?product=${cruise.slug}&type=cruise`}
        inquiryType="cruise"
        product={cruise.slug}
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
