import { Compass, MapPin, Ship } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { RegionCards } from "@/components/explore/region-cards"
import { VietnamMap } from "@/components/explore/vietnam-map"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { SectionHeader } from "@/components/shared/section-header"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { buildPageMetadata } from "@/lib/i18n-metadata"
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
    lqip: "lqip" in c ? (c.lqip as string | undefined) : undefined,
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
    lqip: tour.lqip as string,
    duration: tour.duration,
    price: tour.price,
    rating: tour.rating,
    reviewCount: tour.reviewCount,
    description: tour.description,
    badge: tour.badge,
  }))

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
    >
      {/* Map Section */}
      <section className="mt-12">
          {/* Desktop: Interactive SVG map */}
          <div className="mt-8 hidden lg:block">
            <VietnamMap />
          </div>

          {/* Mobile: Region cards grid */}
          <div className="mt-8">
            <RegionCards />
          </div>
        </section>

        {/* Featured Cruises */}
        {featuredCruises.length > 0 && (
          <section className="mt-20">
            <div className="flex items-center justify-between">
              <SectionHeader
                title={t("featuredCruises")}
                label={t("cruisesLabel")}
                icon={<Ship className="size-5" />}
              />
              <Link
                href="/cruises"
                className="text-sm font-medium text-emerald-bay hover:text-emerald-bay/80"
              >
                {t("viewAll")}
              </Link>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredCruises.map((cruise) => (
                <ProductCard key={cruise.slug} item={cruise} href="/cruises" />
              ))}
            </div>
          </section>
        )}

        {/* Featured Tours */}
        {featuredTours.length > 0 && (
          <section className="mt-20">
            <div className="flex items-center justify-between">
              <SectionHeader
                title={t("featuredTours")}
                label={t("toursLabel")}
                icon={<Compass className="size-5" />}
              />
              <Link href="/tours" className="text-sm font-medium text-emerald-bay hover:text-emerald-bay/80">
                {t("viewAll")}
              </Link>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredTours.map((tour) => (
                <ProductCard key={tour.slug} item={tour} href="/tours" />
              ))}
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="mt-20 rounded-2xl bg-emerald-bay/5 p-8 text-center sm:p-12">
          <MapPin className="mx-auto size-8 text-emerald-bay" />
          <h2 className="mt-4 text-3xl font-bold text-neutral-900 sm:text-4xl">{t("ctaTitle")}</h2>
          <p className="mx-auto mt-3 max-w-xl text-neutral-600">{t("ctaDescription")}</p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button size="lg" asChild>
              <Link href="/cruises">{t("ctaCruises")}</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/tours">{t("ctaTours")}</Link>
            </Button>
          </div>
      </section>
    </ListingPageLayout>
  )
}
