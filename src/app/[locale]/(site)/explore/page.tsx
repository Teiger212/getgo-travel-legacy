import { Compass, Ship } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { RegionCarousel } from "@/components/explore/region-carousel"
import { VietnamMap } from "@/components/explore/vietnam-map"
import { CtaSection } from "@/components/shared/cta-section"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { SectionHeader } from "@/components/shared/section-header"
import { Link } from "@/i18n/navigation"
import { BASE_URL } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { getLqip } from "@/lib/utils"
import { isSanityConfigured } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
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

  const t = await getTranslations("explore")
  const nt = await getTranslations("nav")

  const [cruises, tours] = await Promise.all([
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

  const featuredCruises: ProductCardData[] = (cruises ?? []).map((c) => ({
    name: c.name,
    slug: c.slug,
    imageUrl:
      isSanityConfigured && c.mainImage
        ? urlFor(c.mainImage).width(800).height(450).auto("format").quality(80).url()
        : "/images/cruise-placeholder.jpg",
    lqip: getLqip(c),
    duration: c.duration,
    price: c.price,
    rating: c.rating,
    reviewCount: c.reviewCount,
    description: c.description,
    badge: c.badge,
  }))

  const featuredTours: ProductCardData[] = (tours ?? []).map((tour) => ({
    name: tour.name,
    slug: tour.slug,
    imageUrl:
      isSanityConfigured && tour.mainImage
        ? urlFor(tour.mainImage).width(800).height(450).auto("format").quality(80).url()
        : "/images/tour-placeholder.jpg",
    lqip: getLqip(tour),
    duration: tour.duration,
    price: tour.price,
    rating: tour.rating,
    reviewCount: tour.reviewCount,
    description: tour.description,
    badge: tour.badge,
  }))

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

      {/* Featured Cruises */}
      {featuredCruises.length > 0 && (
        <section className="mt-20 sm:mt-24">
          <div className="flex items-end justify-between">
            <SectionHeader
              title={t("featuredCruises")}
              label={t("cruisesLabel")}
              icon={<Ship className="size-5" />}
            />
            <Link
              href="/cruises"
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-emerald-bay hover:text-emerald-bay/80"
            >
              {t("viewAll")}
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {featuredCruises.map((cruise) => (
              <ProductCard key={cruise.slug} item={cruise} href="/cruises" />
            ))}
          </div>
        </section>
      )}

      {/* Featured Tours */}
      {featuredTours.length > 0 && (
        <section className="mt-20 sm:mt-24">
          <div className="flex items-end justify-between">
            <SectionHeader
              title={t("featuredTours")}
              label={t("toursLabel")}
              icon={<Compass className="size-5" />}
            />
            <Link
              href="/tours"
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-emerald-bay hover:text-emerald-bay/80"
            >
              {t("viewAll")}
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {featuredTours.map((tour) => (
              <ProductCard key={tour.slug} item={tour} href="/tours" />
            ))}
          </div>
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
