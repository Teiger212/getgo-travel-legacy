import type { Metadata } from "next"
import { sanityFetch } from "@/sanity/lib/fetch"
import { FEATURED_CRUISES_QUERY, TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise, SanityTour } from "@/sanity/types"
import { urlFor } from "@/sanity/lib/image"
import { isSanityConfigured } from "@/sanity/lib/client"
import { setRequestLocale } from "next-intl/server"
import { getTranslations } from "next-intl/server"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { FadeIn } from "@/components/animations"
import { Link } from "@/i18n/navigation"
import { VietnamMap } from "@/components/explore/vietnam-map"
import { RegionCards } from "@/components/explore/region-cards"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { Compass, Ship, MapPin } from "lucide-react"

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("exploreTitle")
  const description = t("exploreDescription")
  const canonical =
    locale === "en"
      ? "https://getgotravel.com.vn/explore"
      : `https://getgotravel.com.vn/${locale}/explore`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/explore"),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "GetGo Travel",
      locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

export default async function ExplorePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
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
      query: TOURS_QUERY,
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

  const featuredTours: ProductCardData[] = (tours ?? []).slice(0, 3).map((tour) => ({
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
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: nt("home"), href: "/" },
            { label: t("pageTitle") },
          ]}
          locale={locale}
        />

        {/* Hero */}
        <FadeIn direction="up" className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {t("pageTitle")}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">
            {t("pageDescription")}
          </p>
        </FadeIn>

        {/* Map Section */}
        <section className="mt-12">
          <h2 className="text-2xl font-bold text-neutral-900 sm:text-3xl">
            {t("mapTitle")}
          </h2>
          <p className="mt-2 text-neutral-600">{t("mapSubtitle")}</p>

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
              <div>
                <div className="flex items-center gap-2 text-teal-700">
                  <Ship className="size-5" />
                  <span className="text-sm font-semibold uppercase tracking-wide">
                    {t("cruisesLabel")}
                  </span>
                </div>
                <h2 className="mt-1 text-2xl font-bold text-neutral-900 sm:text-3xl">
                  {t("featuredCruises")}
                </h2>
              </div>
              <Link
                href="/cruises"
                className="text-sm font-medium text-teal-700 hover:text-teal-800"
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
              <div>
                <div className="flex items-center gap-2 text-teal-700">
                  <Compass className="size-5" />
                  <span className="text-sm font-semibold uppercase tracking-wide">
                    {t("toursLabel")}
                  </span>
                </div>
                <h2 className="mt-1 text-2xl font-bold text-neutral-900 sm:text-3xl">
                  {t("featuredTours")}
                </h2>
              </div>
              <Link
                href="/tours"
                className="text-sm font-medium text-teal-700 hover:text-teal-800"
              >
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
        <section className="mt-20 rounded-2xl bg-teal-50 p-8 text-center sm:p-12">
          <MapPin className="mx-auto size-8 text-teal-700" />
          <h2 className="mt-4 text-2xl font-bold text-neutral-900 sm:text-3xl">
            {t("ctaTitle")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-neutral-600">
            {t("ctaDescription")}
          </p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/cruises"
              className="inline-flex h-12 items-center rounded-lg bg-teal-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
            >
              {t("ctaCruises")}
            </Link>
            <Link
              href="/tours"
              className="inline-flex h-12 items-center rounded-lg border border-teal-700 px-6 text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-50"
            >
              {t("ctaTours")}
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}
