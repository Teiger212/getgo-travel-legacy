import { Compass, Ship } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { DecisionShortcuts } from "@/components/conversion/DecisionShortcuts"
import { GuidedSelector } from "@/components/conversion/GuidedSelector"
import { RegionCarousel } from "@/components/explore/region-carousel"
import { VietnamMap } from "@/components/explore/vietnam-map"
import { CtaSection } from "@/components/shared/cta-section"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { SectionHeader } from "@/components/shared/section-header"
import { Link } from "@/i18n/navigation"
import { BASE_URL } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { mapCruiseToCard, mapTourToCard } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { FEATURED_CRUISES_QUERY, FEATURED_TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise, SanityTour } from "@/sanity/types"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/explore",
    locale,
    titleKey: "exploreTitle",
    descriptionKey: "exploreDescription",
    ogImagePath: "/images/hero-fallback.jpg",
  })
}

export default async function ExplorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt, tc, cruises, tours] = await Promise.all([
    getTranslations("explore"),
    getTranslations("nav"),
    getTranslations("common"),
    sanityFetch<SanityCruise[]>({
      query: FEATURED_CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
    sanityFetch<SanityTour[]>({
      query: FEATURED_TOURS_QUERY,
      params: { language: locale },
      tags: ["tour"],
    }),
  ])

  const featuredCruises: ProductCardData[] = (cruises ?? []).map((c) =>
    mapCruiseToCard(c, { imageHeight: 450 }),
  )

  const featuredTours: ProductCardData[] = (tours ?? []).map((tour) =>
    mapTourToCard(tour, { imageHeight: 450 }),
  )

  const pageUrl = locale === "en" ? `${BASE_URL}/explore` : `${BASE_URL}/${locale}/explore`

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
    >
      <JsonLdScript
        data={buildJsonLdGraph(
          generateCollectionPageJsonLd({
            name: t("pageTitle"),
            description: t("pageDescription"),
            url: pageUrl,
            locale,
          }),
        )}
        scriptKey="graph"
      />

      <DecisionShortcuts t={t} />

      <div className="mt-8">
        <GuidedSelector />
      </div>

      {/* Map Section */}
      <section className="mt-12">
        {/* Desktop: Interactive SVG map */}
        <div className="mt-8 hidden lg:block">
          <Suspense
            fallback={<div className="h-[600px] animate-pulse rounded-2xl bg-neutral-100" />}
          >
            <VietnamMap />
          </Suspense>
        </div>

        {/* Mobile: Swipeable region carousel */}
        <div className="mt-8">
          <RegionCarousel />
        </div>
      </section>

      {/* Featured Products — tinted band wrapping both sections (D-07, D-09) */}
      {(featuredCruises.length > 0 || featuredTours.length > 0) && (
        <section
          aria-label="Featured products"
          className="mt-16 rounded-2xl bg-warm-sand/20 px-6 py-12 sm:mt-20 sm:px-8 sm:py-16"
        >
          {/* Featured Cruises */}
          {featuredCruises.length > 0 && (
            <section>
              <div className="flex items-end justify-between">
                <SectionHeader
                  title={t("featuredCruises")}
                  label={t("cruisesLabel")}
                  icon={<Ship className="size-5" />}
                />
                <Link
                  href="/cruises"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-emerald-bay hover:text-emerald-bay/80"
                >
                  {t("viewAll")}
                </Link>
              </div>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {featuredCruises.map((cruise) => (
                  <ProductCard
                    key={cruise.slug}
                    item={cruise}
                    href="/cruises"
                    fromLabel={tc("from")}
                    perGuestLabel={tc("perGuest")}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Featured Tours — 2-col at lg for visual differentiation from cruises (D-08) */}
          {featuredTours.length > 0 && (
            <section className={featuredCruises.length > 0 ? "mt-16 sm:mt-20" : ""}>
              <div className="flex items-end justify-between">
                <SectionHeader
                  title={t("featuredTours")}
                  label={t("toursLabel")}
                  icon={<Compass className="size-5" />}
                />
                <Link
                  href="/tours"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-emerald-bay hover:text-emerald-bay/80"
                >
                  {t("viewAll")}
                </Link>
              </div>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:gap-8">
                {featuredTours.map((tour) => (
                  <ProductCard
                    key={tour.slug}
                    item={tour}
                    href="/tours"
                    fromLabel={tc("from")}
                    perGuestLabel={tc("perGuest")}
                  />
                ))}
              </div>
            </section>
          )}
        </section>
      )}

      {/* CTA */}
      <CtaSection
        title={t("ctaTitle")}
        subtitle={t("ctaDescription")}
        primaryLabel={t("ctaCruises")}
        primaryHref="/cruises"
        secondaryLabel={t("ctaTours")}
        secondaryHref="/tours"
        className="mt-24 rounded-2xl bg-emerald-bay/5 p-8 sm:p-12"
      />
    </ListingPageLayout>
  )
}
