import type { Metadata } from "next"
import { sanityFetch } from "@/sanity/lib/fetch"
import { TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityTour } from "@/sanity/types"
import { urlFor } from "@/sanity/lib/image"
import { isSanityConfigured } from "@/sanity/lib/client"
import { setRequestLocale } from "next-intl/server"
import { getTranslations } from "next-intl/server"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { TourGrid } from "@/components/tour/tour-grid"
import { FadeIn } from "@/components/animations"

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("toursTitle")
  const description = t("toursDescription")
  const canonical =
    locale === "en"
      ? "https://getgotravel.com.vn/tours"
      : `https://getgotravel.com.vn/${locale}/tours`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/tours"),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "GetGo Travel",
      locale,
      type: "website",
      images: [
        {
          url: "https://getgotravel.com.vn/images/og-tours.jpg",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

export default async function ToursPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("tours")
  const nt = await getTranslations("nav")

  const sanityTours = await sanityFetch<SanityTour[]>({
    query: TOURS_QUERY,
    params: { language: locale },
    tags: ["tour"],
  })

  const tours = sanityTours ?? []

  const tourCards = tours.map((tour) => ({
    name: tour.name,
    slug: tour.slug,
    imageUrl:
      isSanityConfigured && tour.mainImage
        ? urlFor(tour.mainImage).width(800).height(500).auto("format").quality(80).url()
        : "/images/tour-placeholder.jpg",
    lqip: tour.lqip,
    duration: tour.duration,
    durationDays: tour.durationDays,
    price: tour.price,
    rating: tour.rating ?? 0,
    reviewCount: tour.reviewCount ?? 0,
    destinations: tour.destinations ?? [],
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

        {/* Page Header */}
        <FadeIn direction="up" className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {t("pageTitle")}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">
            {t("pageDescription")}
          </p>
        </FadeIn>

        {/* Tour Grid with Filters */}
        <TourGrid tours={tourCards} />
      </div>
    </main>
  )
}
